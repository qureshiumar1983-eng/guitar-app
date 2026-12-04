using System.Security.Claims;
using Microsoft.AspNetCore.Identity;

namespace GuitarApp.Api.Data;

/// <summary>
/// Bearer tokens are self-contained and stay valid until they expire, so check
/// the account still exists (e.g. after "delete account" on another device).
/// </summary>
public static class RequireExistingUser
{
    public static TBuilder RequireExistingAccount<TBuilder>(this TBuilder builder) where TBuilder : IEndpointConventionBuilder =>
        builder.AddEndpointFilter(async (ctx, next) =>
        {
            var id = ctx.HttpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
            var users = ctx.HttpContext.RequestServices.GetRequiredService<UserManager<AppUser>>();
            if (id is null || await users.FindByIdAsync(id) is null) return Results.Unauthorized();
            return await next(ctx);
        });
}
