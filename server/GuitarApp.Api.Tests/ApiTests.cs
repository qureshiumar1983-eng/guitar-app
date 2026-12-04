using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using GuitarApp.Api.Sync;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace GuitarApp.Api.Tests;

/// <summary>
/// Runs the real API against a throwaway Postgres database.
/// Set TEST_DATABASE_URL to point elsewhere; the default matches docker-compose.
/// </summary>
public class ApiFactory : WebApplicationFactory<Program>
{
    public static readonly string ConnectionString =
        Environment.GetEnvironmentVariable("TEST_DATABASE_URL")
        ?? "Host=localhost;Port=5432;Database=guitarapp_test;Username=postgres;Password=postgres";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Default", ConnectionString);
        builder.UseSetting("Database:MigrateOnStartup", "true");
    }
}

public class ApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    async Task<HttpClient> SignedIn()
    {
        var client = factory.CreateClient();
        var email = $"user-{Guid.NewGuid():N}@example.com";
        var reg = await client.PostAsJsonAsync("/api/auth/register", new { email, password = "a long passphrase" });
        Assert.Equal(HttpStatusCode.OK, reg.StatusCode);
        var login = await client.PostAsJsonAsync("/api/auth/login", new { email, password = "a long passphrase" });
        login.EnsureSuccessStatusCode();
        var token = (await login.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("accessToken").GetString();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    static SyncItem Item(string collection, string key, object data, long updatedAt) =>
        new(collection, key, JsonSerializer.SerializeToElement(data, Json), updatedAt, false);

    static async Task<PushResponse> Push(HttpClient c, params SyncItem[] items)
    {
        var r = await c.PostAsJsonAsync("/api/sync", new PushRequest([.. items]));
        r.EnsureSuccessStatusCode();
        return (await r.Content.ReadFromJsonAsync<PushResponse>(Json))!;
    }

    static async Task<PullResponse> Pull(HttpClient c, long since = 0) =>
        (await c.GetFromJsonAsync<PullResponse>($"/api/sync?since={since}", Json))!;

    [Fact]
    public async Task Health_is_public()
    {
        var r = await factory.CreateClient().GetAsync("/api/health");
        Assert.Equal(HttpStatusCode.OK, r.StatusCode);
    }

    [Fact]
    public async Task Sync_requires_sign_in()
    {
        var r = await factory.CreateClient().GetAsync("/api/sync");
        Assert.Equal(HttpStatusCode.Unauthorized, r.StatusCode);
    }

    [Fact]
    public async Task Weak_passwords_are_rejected()
    {
        var r = await factory.CreateClient().PostAsJsonAsync("/api/auth/register", new { email = "x@example.com", password = "short" });
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
    }

    [Fact]
    public async Task Push_then_pull_returns_changes_since_a_version()
    {
        var c = await SignedIn();
        var v1 = await Push(c, Item("songs", "a", new { title = "A" }, 100));
        var v2 = await Push(c, Item("practiceDays", "2026-03-01", new { seconds = 60 }, 200));
        Assert.True(v2.Version > v1.Version);

        var all = await Pull(c);
        Assert.Equal(2, all.Records.Count);
        Assert.Equal(v2.Version, all.Version);

        var since = await Pull(c, v1.Version);
        Assert.Equal("practiceDays", Assert.Single(since.Records).Collection);
    }

    [Fact]
    public async Task Newest_change_wins()
    {
        var c = await SignedIn();
        await Push(c, Item("songs", "a", new { title = "new" }, 200));
        var stale = await Push(c, Item("songs", "a", new { title = "old" }, 100));
        Assert.Equal(1, stale.Skipped);

        var rec = Assert.Single((await Pull(c)).Records);
        Assert.Equal("new", rec.Data!.Value.GetProperty("title").GetString());
    }

    [Fact]
    public async Task Deletes_are_synced_as_tombstones()
    {
        var c = await SignedIn();
        await Push(c, Item("songs", "a", new { title = "A" }, 100));
        await Push(c, new SyncItem("songs", "a", null, 200, true));
        var rec = Assert.Single((await Pull(c)).Records);
        Assert.True(rec.Deleted);
        Assert.Null(rec.Data);
    }

    [Fact]
    public async Task Users_only_see_their_own_records()
    {
        var alice = await SignedIn();
        var bob = await SignedIn();
        await Push(alice, Item("songs", "secret", new { title = "Alice's" }, 1));
        Assert.Empty((await Pull(bob)).Records);
    }

    [Fact]
    public async Task Unknown_collections_are_rejected()
    {
        var c = await SignedIn();
        var r = await c.PostAsJsonAsync("/api/sync", new PushRequest([Item("passwords", "x", new { }, 1)]));
        Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
    }

    [Fact]
    public async Task Deleting_the_account_removes_its_data()
    {
        var c = await SignedIn();
        await Push(c, Item("songs", "a", new { title = "A" }, 1));
        var r = await c.PostAsync("/api/auth/delete-account", null);
        Assert.Equal(HttpStatusCode.NoContent, r.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await c.GetAsync("/api/sync")).StatusCode);
    }
}
