using System.Text.Json;
using System.Text.Json.Serialization;

namespace MarketTea.Infrastructure;

internal static class AtomicJson
{
    private static readonly JsonSerializerOptions Json = new()
    {
        MaxDepth = 48,
        RespectRequiredConstructorParameters = true,
        RespectNullableAnnotations = true,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow
    };

    internal static async Task<T> ReadAsync<T>(string path, int limit, CancellationToken token)
    {
        await using var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read);
        if (stream.Length > limit) throw new JsonException("Artifact exceeds its size bound.");
        return await JsonSerializer.DeserializeAsync<T>(stream, Json, token)
            ?? throw new JsonException("Missing artifact.");
    }

    internal static async Task WriteAsync<T>(string path, T value, CancellationToken token, int limit = int.MaxValue)
    {
        var bytes = JsonSerializer.SerializeToUtf8Bytes(value);
        if (bytes.Length > limit) throw new IOException("Artifact exceeds its storage bound.");
        var temporary = path + ".tmp";
        try
        {
            await using (var stream = new FileStream(temporary, FileMode.Create, FileAccess.Write, FileShare.None))
            {
                await stream.WriteAsync(bytes, token);
                await stream.FlushAsync(token);
                stream.Flush(flushToDisk: true);
            }
            File.Move(temporary, path, overwrite: true);
        }
        finally { if (File.Exists(temporary)) File.Delete(temporary); }
    }
}
