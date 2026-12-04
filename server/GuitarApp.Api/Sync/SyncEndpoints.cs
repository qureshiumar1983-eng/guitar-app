using System.Security.Claims;
using System.Text.Json;
using GuitarApp.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace GuitarApp.Api.Sync;

public record SyncItem(string Collection, string Key, JsonElement? Data, long UpdatedAt, bool Deleted);
public record PushRequest(List<SyncItem> Records);
public record PushResponse(long Version, int Applied, int Skipped);
public record PullResponse(long Version, List<SyncItem> Records);

public static class SyncEndpoints
{
    /// <summary>The client stores that may be synced.</summary>
    public static readonly HashSet<string> Collections =
        ["settings", "lessonProgress", "songs", "videoSyncs", "chordStats", "songProgress", "practiceDays"];

    public const int MaxBatch = 500;
    public const int MaxRecordBytes = 256 * 1024;

    public static void MapSyncEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/sync").RequireAuthorization().RequireExistingAccount();
        g.MapGet("/", Pull);
        g.MapPost("/", Push);
    }

    static string UserId(ClaimsPrincipal user) => user.FindFirstValue(ClaimTypes.NameIdentifier)!;

    static async Task<PullResponse> Pull(long? since, ClaimsPrincipal user, AppDbContext db, CancellationToken ct)
    {
        var uid = UserId(user);
        var from = since ?? 0;
        var rows = await db.SyncRecords.AsNoTracking()
            .Where(r => r.UserId == uid && r.Version > from)
            .OrderBy(r => r.Version)
            .ToListAsync(ct);
        var version = await db.SyncRecords.Where(r => r.UserId == uid).MaxAsync(r => (long?)r.Version, ct) ?? 0;
        var items = rows.Select(r => new SyncItem(
            r.Collection, r.Key,
            r.Data is null ? null : JsonDocument.Parse(r.Data).RootElement.Clone(),
            r.UpdatedAt, r.Deleted)).ToList();
        return new PullResponse(version, items);
    }

    static async Task<IResult> Push(PushRequest req, ClaimsPrincipal user, AppDbContext db, CancellationToken ct)
    {
        if (req.Records is null || req.Records.Count == 0) return Results.Ok(new PushResponse(0, 0, 0));
        if (req.Records.Count > MaxBatch) return Results.BadRequest($"At most {MaxBatch} records per push.");
        foreach (var r in req.Records)
        {
            if (!Collections.Contains(r.Collection)) return Results.BadRequest($"Unknown collection '{r.Collection}'.");
            if (string.IsNullOrEmpty(r.Key) || r.Key.Length > 200) return Results.BadRequest("Key must be 1-200 characters.");
            if (!r.Deleted && r.Data is null) return Results.BadRequest("Data is required unless deleted.");
            if (r.Data is { } d && d.GetRawText().Length > MaxRecordBytes) return Results.BadRequest("Record too large.");
        }

        var uid = UserId(user);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        // One push at a time per user, so versions are handed out in commit order.
        await db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock(hashtext({uid}))", ct);

        var version = (await db.SyncRecords.Where(r => r.UserId == uid).MaxAsync(r => (long?)r.Version, ct) ?? 0) + 1;
        var keys = req.Records.Select(r => r.Collection + "\n" + r.Key).ToHashSet();
        var existing = (await db.SyncRecords
                .Where(r => r.UserId == uid && keys.Contains(r.Collection + "\n" + r.Key))
                .ToListAsync(ct))
            .ToDictionary(r => (r.Collection, r.Key));

        int applied = 0, skipped = 0;
        // If a batch has the same record twice, the newest wins.
        foreach (var item in req.Records.GroupBy(r => (r.Collection, r.Key)).Select(g => g.MaxBy(r => r.UpdatedAt)!))
        {
            var data = item.Deleted ? null : item.Data!.Value.GetRawText();
            if (existing.TryGetValue((item.Collection, item.Key), out var row))
            {
                if (row.UpdatedAt > item.UpdatedAt) { skipped++; continue; }
                row.Data = data;
                row.Deleted = item.Deleted;
                row.UpdatedAt = item.UpdatedAt;
                row.Version = version;
            }
            else
            {
                db.SyncRecords.Add(new SyncRecord
                {
                    UserId = uid, Collection = item.Collection, Key = item.Key,
                    Data = data, Deleted = item.Deleted, UpdatedAt = item.UpdatedAt, Version = version,
                });
            }
            applied++;
        }
        skipped += req.Records.Count - applied - skipped;
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new PushResponse(applied > 0 ? version : version - 1, applied, skipped));
    }
}
