using ClimateSmart.Api.Dtos;
using ClimateSmart.Api.Processing;
using Microsoft.AspNetCore.Mvc;

namespace ClimateSmart.Api.Controllers;

[ApiController]
[Route("api/capabilities")]
public class CapabilitiesController : ControllerBase
{
    private readonly IConfiguration _config;
    public CapabilitiesController(IConfiguration config) { _config = config; }

    [HttpGet]
    public ActionResult<CapabilitiesDto> Get()
    {
        var blenderPath = _config["Processing:BlenderPath"] ?? FindBlender();
        var blenderAvailable = !string.IsNullOrWhiteSpace(blenderPath) && System.IO.File.Exists(blenderPath);
        string? blenderVersion = null;

        if (blenderAvailable)
        {
            try
            {
                var psi = new System.Diagnostics.ProcessStartInfo
                {
                    FileName = blenderPath,
                    ArgumentList = { "--version" },
                    RedirectStandardOutput = true,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                };
                var blenderDir = System.IO.Path.GetDirectoryName(blenderPath);
                if (!string.IsNullOrEmpty(blenderDir))
                {
                    var libDir = System.IO.Path.Combine(blenderDir, "libs");
                    if (System.IO.Directory.Exists(libDir))
                        psi.Environment["LD_LIBRARY_PATH"] = libDir;
                }
                using var proc = System.Diagnostics.Process.Start(psi);
                var output = proc?.StandardOutput.ReadToEnd() ?? "";
                var line = output.Split('\n', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault();
                blenderVersion = line?.Trim();
            }
            catch { /* version read is best-effort */ }
        }

        var formats = new List<FormatSupportDto>
        {
            new(".glb", "GLTF Binary", true, "Direct", "Browser-renderable. Stored and served as-is."),
            new(".gltf", "GLTF", true, "Direct", "Browser-renderable. Stored and served as-is."),
            new(".fbx", "Autodesk FBX", blenderAvailable, "Blender conversion", blenderAvailable
                ? "Stored + converted to optimised GLB via Blender."
                : "Stored. Conversion to GLB requires Blender (not installed)."),
            new(".obj", "Wavefront OBJ", blenderAvailable, "Blender conversion", blenderAvailable
                ? "Stored + converted to optimised GLB via Blender."
                : "Stored. Conversion to GLB requires Blender (not installed)."),
            new(".ifc", "Industry Foundation Classes", blenderAvailable, "Blender conversion", blenderAvailable
                ? "Stored + converted to optimised GLB via Blender."
                : "Stored. Conversion to GLB requires Blender (not installed)."),
            new(".skp", "SketchUp", blenderAvailable, "Blender conversion", blenderAvailable
                ? "Stored + converted to optimised GLB via Blender."
                : "Stored. Conversion to GLB requires Blender (not installed)."),
            new(".rvt", "Revit", blenderAvailable, "Blender conversion", blenderAvailable
                ? "Stored + converted to optimised GLB via Blender."
                : "Stored. Conversion to GLB requires Blender (not installed)."),
        };

        return Ok(new CapabilitiesDto(blenderAvailable, blenderVersion, "GLB", formats));
    }

    private static string? FindBlender()
    {
        var candidates = new[]
        {
            "/usr/local/bin/blender",
            "/usr/bin/blender",
            "/opt/blender/blender",
            "/tmp/opencode/blender/blender-4.2.9-linux-x64/blender",
        };
        return candidates.FirstOrDefault(System.IO.File.Exists);
    }
}
