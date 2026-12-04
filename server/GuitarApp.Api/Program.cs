using GuitarApp.Api.Data;
using GuitarApp.Api.Sync;
using GuitarApp.Api.YouTube;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(o =>
    o.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

builder.Services.AddDataProtection()
    .SetApplicationName("GuitarApp")
    .PersistKeysToDbContext<AppDbContext>();

builder.Services.AddAuthorization();
builder.Services
    .AddIdentityApiEndpoints<AppUser>(o =>
    {
        // Long passphrases over symbol rules.
        o.Password.RequiredLength = 8;
        o.Password.RequireDigit = false;
        o.Password.RequireLowercase = false;
        o.Password.RequireUppercase = false;
        o.Password.RequireNonAlphanumeric = false;
        o.User.RequireUniqueEmail = true;
        o.Lockout.MaxFailedAccessAttempts = 10;
    })
    .AddEntityFrameworkStores<AppDbContext>();

builder.Services.AddHttpClient("youtube");

// The web app normally calls the API through the Vite dev proxy (same origin).
// Extra origins, e.g. a separately hosted front end, go in Cors:Origins.
var origins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? [];
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

if (app.Configuration.GetValue("Database:MigrateOnStartup", true))
{
    using var scope = app.Services.CreateScope();
    scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.Migrate();
}

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/health", (IConfiguration c) => new
{
    ok = true,
    youtubeSearch = !string.IsNullOrWhiteSpace(c["YouTube:ApiKey"]),
});

// /api/auth/register, /login, /refresh, /manage/info ... (bearer tokens)
app.MapGroup("/api/auth").MapIdentityApi<AppUser>();

app.MapPost("/api/auth/delete-account", async (System.Security.Claims.ClaimsPrincipal user, UserManager<AppUser> users) =>
{
    var u = await users.GetUserAsync(user);
    if (u is null) return Results.NotFound();
    var r = await users.DeleteAsync(u); // sync records cascade
    return r.Succeeded ? Results.NoContent() : Results.Problem("Could not delete the account.");
}).RequireAuthorization();

app.MapSyncEndpoints();
app.MapYouTubeEndpoints();

app.Run();

public partial class Program;
