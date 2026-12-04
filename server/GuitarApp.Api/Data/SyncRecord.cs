namespace GuitarApp.Api.Data;

/// <summary>
/// One client record (a song, a lesson's progress, a day of practice...) stored
/// as JSON. The server doesn't interpret it: the client owns the schema and merges.
/// </summary>
public class SyncRecord
{
    public long Id { get; set; }
    public required string UserId { get; set; }
    /// <summary>Client store name, e.g. "songs".</summary>
    public required string Collection { get; set; }
    public required string Key { get; set; }
    /// <summary>The record as JSON; null when deleted.</summary>
    public string? Data { get; set; }
    /// <summary>Client time of the last change (ms since epoch). Newest wins.</summary>
    public long UpdatedAt { get; set; }
    public bool Deleted { get; set; }
    /// <summary>Per-user change counter; clients pull everything above the last one they saw.</summary>
    public long Version { get; set; }
}
