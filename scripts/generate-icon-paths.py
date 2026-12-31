"""Convert the installed MaterialCommunityIcons font to local icon paths."""
import json
import re
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

root = Path(__file__).resolve().parent.parent
vendor = root / "node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons"
glyphs = json.loads((vendor / "glyphmaps/MaterialCommunityIcons.json").read_text())
names = {"help-circle-outline", "code-tags", "home", "send"}
for folder in ("app", "components", "shared", "lib", "constants"):
    for file in (root / folder).rglob("*"):
        if file.suffix in (".tsx", ".ts", ".js") and file.name != "icon-paths.ts":
            names.update(re.findall(r"""['"]([a-z][a-z0-9-]{1,70})['"]""", file.read_text()))
font = TTFont(vendor / "Fonts/MaterialCommunityIcons.ttf")
glyph_set, cmap = font.getGlyphSet(), font.getBestCmap()
paths = {}
for key in sorted(names.intersection(glyphs)):
    pen = SVGPathPen(glyph_set)
    glyph_set[cmap[glyphs[key]]].draw(TransformPen(pen, (1, 0, 0, -1, 0, font["hhea"].ascent)))
    paths[key] = pen.getCommands()
target = root / "shared/icon-paths.ts"
target.write_text("// Generated from the existing MaterialCommunityIcons font. See assets/icons/LICENSE.txt.\n"
                  "export const ICON_PATHS: Readonly<Record<string, string>> = "
                  + json.dumps(paths, indent=2) + ";\n"
                  "export const iconPath = (name: string): string => Object.prototype.hasOwnProperty.call(ICON_PATHS, name) ? ICON_PATHS[name] : ICON_PATHS['help-circle-outline'];\n")
print(f"{len(paths)} local icon paths")
