FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY GuitarApp.Api/GuitarApp.Api.csproj GuitarApp.Api/
RUN dotnet restore GuitarApp.Api/GuitarApp.Api.csproj
COPY GuitarApp.Api/ GuitarApp.Api/
RUN dotnet publish GuitarApp.Api/GuitarApp.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
USER app
ENTRYPOINT ["dotnet", "GuitarApp.Api.dll"]
