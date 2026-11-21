using Grill.Api.Models;
using Grill.Api.Data;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();

var app = builder.Build();

app.MapGet("/api/health", () => new
{
    status = "ok",
    time = DateTimeOffset.Now.ToString("o"),
});

app.MapControllers();

app.Run();




