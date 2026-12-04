using Grill.Api.Options;
using Grill.Api.Services;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();

builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));


builder.Services.AddSingleton(AppPaths.From(builder.Configuration, builder.Environment));
builder.Services.AddScoped<CheckRunner>();
builder.Services.AddSingleton<ReportStore>();
builder.Services.AddScoped<Doctor>();
builder.Services.AddScoped<HookInstaller>();




var app = builder.Build();

app.UseCors();

app.MapGet("/api/health", () => new
{
    status = "ok",
    time = DateTimeOffset.Now.ToString("o"),
});

app.MapControllers();

app.Run();




