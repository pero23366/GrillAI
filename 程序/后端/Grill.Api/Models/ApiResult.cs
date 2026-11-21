namespace Grill.Api.Models;

public record ApiResult<T>
{
    public int Code { get; init; }
    public string Message { get; init; } = "";
    public T? Data { get; init; }

    public static ApiResult<T> Success(T data)
    {
        return new ApiResult<T> { Code = 0, Message = "ok", Data = data };
    }

    public static ApiResult<T> Fail(string message)
    {
        return new ApiResult<T> { Code = 1, Message = message };
    }
}
