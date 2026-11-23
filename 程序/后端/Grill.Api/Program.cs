using Grill.Api.Models;
using Grill.Api.Data;
using Grill.Api.Services;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddScoped<CheckRunner>();
builder.Services.AddSingleton<ReportStore>();


var app = builder.Build();

app.MapGet("/api/health", () => new
{
    status = "ok",
    time = DateTimeOffset.Now.ToString("o"),
});

app.MapControllers();

app.Run();




