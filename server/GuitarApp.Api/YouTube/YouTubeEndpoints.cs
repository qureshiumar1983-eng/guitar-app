using GuitarApp.Api.Data;
using System.Text.Json;

namespace GuitarApp.Api.YouTube;

public record VideoResult(string VideoId, string Title, string Channel, string Thumbnail);

/// <summary>
/// Search proxy so the YouTube key can stay on the server.
/// Embeddable videos only; the app plays them with the official IFrame player.
/// </summary>
public static class YouTubeEndpoints
{
    public static void MapYouTubeEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/youtube/search", Search).RequireAuthorization().RequireExistingAccount();
    }

    static async Task<IResult> Search(string q, IConfiguration config, IHttpClientFactory http, CancellationToken ct)
    {
        var key = config["YouTube:ApiKey"];
        if (string.IsNullOrWhiteSpace(key))
            return Results.Problem("YouTube search is not set up on the server.", statusCode: 503);
        if (string.IsNullOrWhiteSpace(q) || q.Length > 200) return Results.BadRequest("Query must be 1-200 characters.");

        var url = "https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=12"
                  + "&q=" + Uri.EscapeDataString(q) + "&key=" + Uri.EscapeDataString(key);
        using var res = await http.CreateClient("youtube").GetAsync(url, ct);
        using var doc = await JsonDocument.ParseAsync(await res.Content.ReadAsStreamAsync(ct), cancellationToken: ct);
        if (!res.IsSuccessStatusCode)
        {
            var msg = doc.RootElement.TryGetProperty("error", out var e) && e.TryGetProperty("message", out var m)
                ? m.GetString() : null;
            return Results.Problem(msg ?? "YouTube search failed.", statusCode: 502);
        }

        var items = new List<VideoResult>();
        foreach (var it in doc.RootElement.GetProperty("items").EnumerateArray())
        {
            var id = it.GetProperty("id").GetProperty("videoId").GetString()!;
            var sn = it.GetProperty("snippet");
            var thumbs = sn.GetProperty("thumbnails");
            var thumb = thumbs.TryGetProperty("medium", out var t) ? t.GetProperty("url").GetString()
                : $"https://i.ytimg.com/vi/{id}/mqdefault.jpg";
            items.Add(new VideoResult(id,
                System.Net.WebUtility.HtmlDecode(sn.GetProperty("title").GetString() ?? ""),
                System.Net.WebUtility.HtmlDecode(sn.GetProperty("channelTitle").GetString() ?? ""),
                thumb!));
        }
        return Results.Ok(items);
    }
}
