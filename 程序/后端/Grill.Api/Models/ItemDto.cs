namespace Grill.Api.Models;

public record ItemDto
{
    public string PageId { get; init; } = "";
    public string Status { get; init; } = "";
    public string Strength { get; init; } = "";
    public string Symptom { get; init; } = "";
    public string WhyItMatters { get; init; } = "";
    public string Trust { get; init; } = "";
    public string ManualCheck { get; init; } = "";
    public string ChallengeForHuman { get; init; } = "";
    public string? Detail { get; init; }
}