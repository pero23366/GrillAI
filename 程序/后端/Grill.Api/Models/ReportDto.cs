namespace Grill.Api.Models;

public record SummaryDto
{
    public int Total { get; init; }
    public int Red { get; init; }
    public int Yellow { get; init; }
    public int Green { get; init; }
}


public record ReportDto
{
    public string RunId { get; init; } = "";
    public string Title { get; init; } = "";
    public string GeneratedAt { get; init; } = "";
    public string Source { get; init; } = "";
    public SummaryDto Summary { get; init; } = new SummaryDto();
    public List<ItemDto> Items { get; init; } = new List<ItemDto>();
}
