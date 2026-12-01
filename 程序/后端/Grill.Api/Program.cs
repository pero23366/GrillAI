using Grill.Api.Services;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddScoped<CheckRunner>();
builder.Services.AddSingleton<ReportStore>();
builder.Services.AddScoped<Doctor>();
builder.Services.AddScoped<HookInstaller>();




var app = builder.Build();

app.MapGet("/api/health", () => new
{
    status = "ok",
    time = DateTimeOffset.Now.ToString("o"),
});

app.MapControllers();

app.Run();




