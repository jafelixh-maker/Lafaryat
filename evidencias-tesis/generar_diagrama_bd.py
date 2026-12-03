from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


OUTPUT_DIR = Path(__file__).resolve().parent

BLUE = "#2f6f9e"
BLUE_DARK = "#245a81"
BLUE_SOFT = "#dbeaf4"
INK = "#334155"
MUTED = "#64748b"
LINE = "#91a4b3"
GRID = "#d8e0e6"
ROW_A = "#ffffff"
ROW_B = "#f5f7f9"
BG = "#f8fafc"
PK = "#b7791f"
FK = "#2f6f9e"
REQUIRED = "#475569"


def font(name: str, size: int):
    path = Path("C:/Windows/Fonts") / name
    return ImageFont.truetype(str(path), size=size)


FONT_TITLE = font("seguisb.ttf", 48)
FONT_SUBTITLE = font("segoeui.ttf", 25)
FONT_HEADER = font("seguisb.ttf", 27)
FONT_FIELD = font("segoeui.ttf", 22)
FONT_TYPE = font("consola.ttf", 20)
FONT_BADGE = font("seguisb.ttf", 16)
FONT_LEGEND = font("segoeui.ttf", 21)

HEADER_H = 58
ROW_H = 39
TABLE_W = 860


TABLES = {
    "categories": [
        ("id", "bigint", "PK", True),
        ("parent_id", "bigint", "FK", False),
        ("name", "varchar(255)", "", True),
        ("description", "varchar(255)", "", False),
        ("is_active", "boolean", "", True),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
        ("deleted_at", "timestamp", "", False),
    ],
    "laboratories": [
        ("id", "bigint", "PK", True),
        ("name", "varchar(255)", "", True),
        ("ruc", "varchar(11)", "UQ", False),
        ("address", "varchar(255)", "", False),
        ("phone", "varchar(255)", "", False),
        ("email", "varchar(255)", "", False),
        ("contact_name", "varchar(255)", "", False),
        ("is_active", "boolean", "", True),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
        ("deleted_at", "timestamp", "", False),
    ],
    "products": [
        ("id", "bigint", "PK", True),
        ("category_id", "bigint", "FK", True),
        ("laboratory_id", "bigint", "FK", True),
        ("name", "varchar(255)", "", True),
        ("slug", "varchar(255)", "UQ", True),
        ("sku", "varchar(255)", "UQ", False),
        ("barcode", "varchar(255)", "UQ", False),
        ("purchase_price", "decimal(10,2)", "", True),
        ("sale_price", "decimal(10,2)", "", True),
        ("min_stock", "integer", "", True),
        ("current_stock", "integer", "", True),
        ("description", "text", "", False),
        ("is_active", "boolean", "", True),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
        ("deleted_at", "timestamp", "", False),
    ],
    "batches": [
        ("id", "bigint", "PK", True),
        ("product_id", "bigint", "FK", True),
        ("batch_number", "varchar(255)", "UQ", True),
        ("manufacturing_date", "date", "", False),
        ("expiration_date", "date", "", True),
        ("initial_quantity", "integer", "", True),
        ("current_quantity", "integer", "", True),
        ("status", "enum", "", True),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
        ("deleted_at", "timestamp", "", False),
    ],
    "entries": [
        ("id", "bigint", "PK", True),
        ("laboratory_id", "bigint", "FK", True),
        ("user_id", "bigint", "FK", True),
        ("entry_number", "varchar(255)", "UQ", True),
        ("invoice_number", "varchar(255)", "", False),
        ("entry_date", "date", "", True),
        ("total_amount", "decimal(10,2)", "", True),
        ("status", "enum", "", True),
        ("notes", "text", "", False),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
        ("deleted_at", "timestamp", "", False),
    ],
    "entry_details": [
        ("id", "bigint", "PK", True),
        ("entry_id", "bigint", "FK", True),
        ("product_id", "bigint", "FK", True),
        ("batch_id", "bigint", "FK", True),
        ("quantity", "integer", "", True),
        ("unit_price", "decimal(10,2)", "", True),
        ("subtotal", "decimal(10,2)", "", True),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
    ],
    "departures": [
        ("id", "bigint", "PK", True),
        ("user_id", "bigint", "FK", True),
        ("departure_number", "varchar(255)", "UQ", True),
        ("customer_document", "varchar(255)", "", False),
        ("customer_name", "varchar(255)", "", False),
        ("customer_document_type", "enum", "", False),
        ("departure_type", "enum", "", True),
        ("departure_date", "date", "", True),
        ("total_amount", "decimal(10,2)", "", True),
        ("status", "enum", "", True),
        ("notes", "text", "", False),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
        ("deleted_at", "timestamp", "", False),
    ],
    "departure_details": [
        ("id", "bigint", "PK", True),
        ("departure_id", "bigint", "FK", True),
        ("product_id", "bigint", "FK", True),
        ("batch_id", "bigint", "FK", True),
        ("quantity", "integer", "", True),
        ("unit_price", "decimal(10,2)", "", True),
        ("subtotal", "decimal(10,2)", "", True),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
    ],
    "stock_movements": [
        ("id", "bigint", "PK", True),
        ("product_id", "bigint", "FK", True),
        ("batch_id", "bigint", "FK", True),
        ("user_id", "bigint", "FK", True),
        ("moveable_type", "varchar(255)", "POLY", False),
        ("moveable_id", "bigint", "POLY", False),
        ("type", "enum", "", True),
        ("quantity", "integer", "", True),
        ("stock_before", "integer", "", True),
        ("stock_after", "integer", "", True),
        ("reference", "varchar(255)", "", False),
        ("notes", "text", "", False),
        ("moved_at", "timestamp", "", True),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
    ],
    "users": [
        ("id", "bigint", "PK", True),
        ("name", "varchar(255)", "", True),
        ("email", "varchar(255)", "UQ", True),
        ("email_verified_at", "timestamp", "", False),
        ("password", "varchar(255)", "", True),
        ("two_factor_secret", "text", "", False),
        ("two_factor_recovery_codes", "text", "", False),
        ("two_factor_confirmed_at", "timestamp", "", False),
        ("remember_token", "varchar(100)", "", False),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
    ],
    "roles": [
        ("id", "bigint", "PK", True),
        ("name", "varchar(255)", "UQ", True),
        ("guard_name", "varchar(255)", "UQ", True),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
    ],
    "permissions": [
        ("id", "bigint", "PK", True),
        ("name", "varchar(255)", "UQ", True),
        ("guard_name", "varchar(255)", "UQ", True),
        ("created_at", "timestamp", "", False),
        ("updated_at", "timestamp", "", False),
    ],
    "model_has_roles": [
        ("role_id", "bigint", "PK/FK", True),
        ("model_type", "varchar(255)", "PK", True),
        ("model_id", "bigint", "PK/POLY", True),
    ],
    "model_has_permissions": [
        ("permission_id", "bigint", "PK/FK", True),
        ("model_type", "varchar(255)", "PK", True),
        ("model_id", "bigint", "PK/POLY", True),
    ],
    "role_has_permissions": [
        ("permission_id", "bigint", "PK/FK", True),
        ("role_id", "bigint", "PK/FK", True),
    ],
}


def table_height(name):
    return HEADER_H + ROW_H * len(TABLES[name])


def table_metrics(layout):
    data = {}
    for name, (x, y, *rest) in layout.items():
        width = rest[0] if rest else TABLE_W
        data[name] = {
            "x": x,
            "y": y,
            "w": width,
            "h": table_height(name),
            "rows": {
                row[0]: y + HEADER_H + i * ROW_H + ROW_H // 2
                for i, row in enumerate(TABLES[name])
            },
        }
    return data


def draw_badge(draw, x, y, text, color):
    if not text:
        return
    bbox = draw.textbbox((0, 0), text, font=FONT_BADGE)
    width = bbox[2] - bbox[0] + 14
    draw.rounded_rectangle((x, y - 12, x + width, y + 12), radius=5, fill=color)
    draw.text((x + 7, y), text, font=FONT_BADGE, fill="white", anchor="lm")


def draw_table(draw, name, metric):
    x, y, w, h = metric["x"], metric["y"], metric["w"], metric["h"]
    draw.rounded_rectangle((x + 8, y + 10, x + w + 8, y + h + 10), radius=7, fill="#dbe3e9")
    draw.rectangle((x, y, x + w, y + h), fill=ROW_A, outline=GRID, width=2)
    draw.rectangle((x, y, x + w, y + HEADER_H), fill=BLUE)
    draw.text((x + 20, y + HEADER_H // 2), name, font=FONT_HEADER, fill="white", anchor="lm")

    for index, (field, datatype, key, required) in enumerate(TABLES[name]):
        top = y + HEADER_H + index * ROW_H
        middle = top + ROW_H // 2
        draw.rectangle((x, top, x + w, top + ROW_H), fill=ROW_A if index % 2 == 0 else ROW_B)
        draw.line((x, top + ROW_H, x + w, top + ROW_H), fill=GRID, width=1)
        draw.text((x + 18, middle), field, font=FONT_FIELD, fill=INK, anchor="lm")

        badge_x = x + int(w * 0.49)
        if key:
            badge_color = PK if "PK" in key and "FK" not in key else FK
            if key == "POLY" or "POLY" in key:
                badge_color = MUTED
            draw_badge(draw, badge_x, middle, key, badge_color)

        type_x = x + w - 54
        draw.text((type_x, middle), datatype, font=FONT_TYPE, fill=MUTED, anchor="rm")
        if required:
            draw_badge(draw, x + w - 44, middle, "NN", REQUIRED)


def dashed_line(draw, points, fill, width=4, dash=16, gap=10):
    for a, b in zip(points, points[1:]):
        x1, y1 = a
        x2, y2 = b
        length = max(abs(x2 - x1), abs(y2 - y1))
        if length == 0:
            continue
        steps = max(1, int(length / (dash + gap)))
        for i in range(steps + 1):
            start = i * (dash + gap)
            end = min(start + dash, length)
            if start >= length:
                break
            if x1 == x2:
                direction = 1 if y2 >= y1 else -1
                draw.line((x1, y1 + direction * start, x2, y1 + direction * end), fill=fill, width=width)
            else:
                direction = 1 if x2 >= x1 else -1
                draw.line((x1 + direction * start, y1, x1 + direction * end, y2), fill=fill, width=width)


def connector(draw, metrics, parent, parent_field, child, child_field, dashed=False, lane=None):
    p = metrics[parent]
    c = metrics[child]
    py = p["rows"][parent_field]
    cy = c["rows"][child_field]

    if parent == child:
        x = p["x"] - 30
        points = [(p["x"], py), (x, py), (x, cy), (p["x"], cy)]
        child_side = "left"
    elif p["x"] + p["w"] <= c["x"]:
        start = (p["x"] + p["w"], py)
        end = (c["x"], cy)
        mid = lane if lane is not None else (start[0] + end[0]) // 2
        points = [start, (mid, py), (mid, cy), end]
        child_side = "left"
    elif c["x"] + c["w"] <= p["x"]:
        start = (p["x"], py)
        end = (c["x"] + c["w"], cy)
        mid = lane if lane is not None else (start[0] + end[0]) // 2
        points = [start, (mid, py), (mid, cy), end]
        child_side = "right"
    else:
        start = (p["x"] + p["w"] // 2, p["y"] + p["h"])
        end = (c["x"] + c["w"] // 2, c["y"])
        mid_y = lane if lane is not None else (start[1] + end[1]) // 2
        points = [start, (start[0], mid_y), (end[0], mid_y), end]
        child_side = "top"

    if dashed:
        dashed_line(draw, points, LINE, width=4)
    else:
        draw.line(points, fill=LINE, width=4, joint="curve")

    sx, sy = points[0]
    if len(points) > 1:
        nx, ny = points[1]
        if nx != sx:
            draw.line((sx, sy - 10, sx, sy + 10), fill=LINE, width=4)
        else:
            draw.line((sx - 10, sy, sx + 10, sy), fill=LINE, width=4)

    ex, ey = points[-1]
    if child_side == "left":
        draw.line((ex, ey, ex - 18, ey - 12), fill=LINE, width=4)
        draw.line((ex, ey, ex - 18, ey + 12), fill=LINE, width=4)
    elif child_side == "right":
        draw.line((ex, ey, ex + 18, ey - 12), fill=LINE, width=4)
        draw.line((ex, ey, ex + 18, ey + 12), fill=LINE, width=4)
    else:
        draw.line((ex, ey, ex - 12, ey - 18), fill=LINE, width=4)
        draw.line((ex, ey, ex + 12, ey - 18), fill=LINE, width=4)


def draw_title(draw, title, subtitle, width):
    draw.text((70, 55), title, font=FONT_TITLE, fill=BLUE_DARK)
    draw.text((72, 118), subtitle, font=FONT_SUBTITLE, fill=MUTED)
    draw.line((70, 165, width - 70, 165), fill=BLUE_SOFT, width=4)


def draw_legend(draw, x, y):
    items = [
        ("PK", PK, "Clave primaria"),
        ("FK", FK, "Clave foránea"),
        ("UQ", BLUE_DARK, "Valor único"),
        ("NN", REQUIRED, "Campo obligatorio"),
        ("POLY", MUTED, "Relación polimórfica"),
    ]
    cursor = x
    for badge, color, label in items:
        draw_badge(draw, cursor, y, badge, color)
        badge_width = draw.textbbox((0, 0), badge, font=FONT_BADGE)[2] + 14
        cursor += badge_width + 10
        draw.text((cursor, y), label, font=FONT_LEGEND, fill=MUTED, anchor="lm")
        cursor += draw.textbbox((0, 0), label, font=FONT_LEGEND)[2] + 38


def render_diagram(filename, size, title, subtitle, layout, relations):
    image = Image.new("RGB", size, BG)
    draw = ImageDraw.Draw(image)
    metrics = table_metrics(layout)
    draw_title(draw, title, subtitle, size[0])
    draw_legend(draw, 72, 205)

    for relation in relations:
        connector(draw, metrics, **relation)

    for name in layout:
        draw_table(draw, name, metrics[name])

    image.save(OUTPUT_DIR / filename, quality=96, dpi=(180, 180))


OPERATIONAL_LAYOUT = {
    "categories": (80, 320, 800),
    "laboratories": (80, 1120, 800),
    "users": (80, 1980, 800),
    "products": (1040, 400, 860),
    "batches": (2090, 320, 830),
    "entries": (2090, 980, 830),
    "departures": (2090, 1740, 830),
    "entry_details": (3100, 850, 820),
    "departure_details": (3100, 1780, 820),
    "stock_movements": (4090, 900, 900),
}

OPERATIONAL_RELATIONS = [
    dict(parent="categories", parent_field="id", child="categories", child_field="parent_id"),
    dict(parent="categories", parent_field="id", child="products", child_field="category_id"),
    dict(parent="laboratories", parent_field="id", child="products", child_field="laboratory_id"),
    dict(parent="products", parent_field="id", child="batches", child_field="product_id"),
    dict(parent="laboratories", parent_field="id", child="entries", child_field="laboratory_id", lane=1975),
    dict(parent="users", parent_field="id", child="entries", child_field="user_id", lane=1985),
    dict(parent="users", parent_field="id", child="departures", child_field="user_id", lane=1995),
    dict(parent="entries", parent_field="id", child="entry_details", child_field="entry_id"),
    dict(parent="products", parent_field="id", child="entry_details", child_field="product_id", lane=2980),
    dict(parent="batches", parent_field="id", child="entry_details", child_field="batch_id", lane=3000),
    dict(parent="departures", parent_field="id", child="departure_details", child_field="departure_id"),
    dict(parent="products", parent_field="id", child="departure_details", child_field="product_id", lane=3010),
    dict(parent="batches", parent_field="id", child="departure_details", child_field="batch_id", lane=3030),
    dict(parent="products", parent_field="id", child="stock_movements", child_field="product_id", lane=4000),
    dict(parent="batches", parent_field="id", child="stock_movements", child_field="batch_id", lane=4020),
    dict(parent="users", parent_field="id", child="stock_movements", child_field="user_id", lane=4010),
    dict(parent="entry_details", parent_field="id", child="stock_movements", child_field="moveable_id", dashed=True),
    dict(parent="departure_details", parent_field="id", child="stock_movements", child_field="moveable_id", dashed=True),
]

SECURITY_LAYOUT = {
    "users": (100, 400, 880),
    "model_has_roles": (1180, 350, 770),
    "model_has_permissions": (1180, 900, 770),
    "roles": (2240, 320, 780),
    "role_has_permissions": (2240, 920, 780),
    "permissions": (3300, 650, 780),
}

SECURITY_RELATIONS = [
    dict(parent="users", parent_field="id", child="model_has_roles", child_field="model_id", dashed=True),
    dict(parent="roles", parent_field="id", child="model_has_roles", child_field="role_id"),
    dict(parent="users", parent_field="id", child="model_has_permissions", child_field="model_id", dashed=True),
    dict(parent="permissions", parent_field="id", child="model_has_permissions", child_field="permission_id"),
    dict(parent="roles", parent_field="id", child="role_has_permissions", child_field="role_id"),
    dict(parent="permissions", parent_field="id", child="role_has_permissions", child_field="permission_id"),
]


render_diagram(
    "15-diseno-base-datos-operativo.png",
    (5100, 2700),
    "Diseño de base de datos — LAFARYAT",
    "Modelo operativo de inventario, ingresos, salidas, lotes y trazabilidad",
    OPERATIONAL_LAYOUT,
    OPERATIONAL_RELATIONS,
)

render_diagram(
    "16-diseno-base-datos-seguridad.png",
    (4200, 1550),
    "Diseño de base de datos — Seguridad y accesos",
    "Usuarios, roles y permisos del sistema LAFARYAT",
    SECURITY_LAYOUT,
    SECURITY_RELATIONS,
)

operational = Image.open(OUTPUT_DIR / "15-diseno-base-datos-operativo.png")
security = Image.open(OUTPUT_DIR / "16-diseno-base-datos-seguridad.png")
combined = Image.new("RGB", (5100, operational.height + security.height + 80), BG)
combined.paste(operational, (0, 0))
combined.paste(security, ((5100 - security.width) // 2, operational.height + 80))
combined.save(
    OUTPUT_DIR / "17-diseno-base-datos-completo.png",
    quality=96,
    dpi=(180, 180),
)


# Versión fiel al estilo de la imagen de referencia: sin títulos, leyendas,
# colores semánticos ni tarjetas decorativas.
REF_HEADER = "#2f6d99"
REF_BODY = "#f2f2f2"
REF_TEXT = "#737373"
REF_LINE = "#b9b9b9"
REF_NN_BG = "#dedede"
REF_NN_TEXT = "#777777"
REF_HEADER_H = 48
REF_ROW_H = 38
REF_HEADER_FONT = font("seguisb.ttf", 23)
REF_FIELD_FONT = font("segoeui.ttf", 20)
REF_TYPE_FONT = font("segoeui.ttf", 19)
REF_NN_FONT = font("seguisb.ttf", 16)


def ref_height(name):
    return REF_HEADER_H + REF_ROW_H * len(TABLES[name])


def ref_metrics(layout):
    result = {}
    for name, (x, y, *rest) in layout.items():
        width = rest[0] if rest else TABLE_W
        result[name] = {
            "x": x,
            "y": y,
            "w": width,
            "h": ref_height(name),
            "rows": {
                row[0]: y + REF_HEADER_H + index * REF_ROW_H + REF_ROW_H // 2
                for index, row in enumerate(TABLES[name])
            },
        }
    return result


def draw_key_icon(draw, x, y):
    draw.ellipse((x, y - 6, x + 11, y + 5), outline=REF_TEXT, width=2)
    draw.line((x + 9, y + 3, x + 19, y + 13), fill=REF_TEXT, width=2)
    draw.line((x + 14, y + 8, x + 18, y + 4), fill=REF_TEXT, width=2)


def draw_ref_table(draw, name, metric):
    x, y, w, h = metric["x"], metric["y"], metric["w"], metric["h"]
    draw.rectangle((x, y, x + w, y + h), fill=REF_BODY)
    draw.rectangle((x, y, x + w, y + REF_HEADER_H), fill=REF_HEADER)
    draw.text((x + 16, y + REF_HEADER_H // 2), name, font=REF_HEADER_FONT, fill="white", anchor="lm")

    for index, (field, datatype, key, required) in enumerate(TABLES[name]):
        middle = y + REF_HEADER_H + index * REF_ROW_H + REF_ROW_H // 2
        field_x = x + 16
        draw.text((field_x, middle), field, font=REF_FIELD_FONT, fill=REF_TEXT, anchor="lm")

        if "PK" in key and (field == "id" or name in {"model_has_roles", "model_has_permissions", "role_has_permissions"}):
            field_width = draw.textbbox((0, 0), field, font=REF_FIELD_FONT)[2]
            draw_key_icon(draw, field_x + field_width + 7, middle - 1)

        type_right = x + w - 15
        if required:
            nn_w, nn_h = 34, 26
            nn_x = x + w - nn_w - 10
            draw.rectangle((nn_x, middle - nn_h // 2, nn_x + nn_w, middle + nn_h // 2), fill=REF_NN_BG)
            draw.text((nn_x + nn_w // 2, middle), "NN", font=REF_NN_FONT, fill=REF_NN_TEXT, anchor="mm")
            type_right = nn_x - 10

        draw.text((type_right, middle), datatype, font=REF_TYPE_FONT, fill=REF_TEXT, anchor="rm")


def ref_dashed_line(draw, points):
    dashed_line(draw, points, REF_LINE, width=3, dash=12, gap=9)


def ref_connector(draw, metrics, parent, parent_field, child, child_field, dashed=False, lane=None):
    p = metrics[parent]
    c = metrics[child]
    py = p["rows"][parent_field]
    cy = c["rows"][child_field]

    if parent == child:
        side = p["x"] - 26
        points = [(p["x"], py), (side, py), (side, cy), (p["x"], cy)]
        direction = "left"
    elif p["x"] + p["w"] <= c["x"]:
        start = (p["x"] + p["w"], py)
        end = (c["x"], cy)
        middle = lane if lane is not None else (start[0] + end[0]) // 2
        points = [start, (middle, py), (middle, cy), end]
        direction = "left"
    elif c["x"] + c["w"] <= p["x"]:
        start = (p["x"], py)
        end = (c["x"] + c["w"], cy)
        middle = lane if lane is not None else (start[0] + end[0]) // 2
        points = [start, (middle, py), (middle, cy), end]
        direction = "right"
    else:
        start = (p["x"] + p["w"] // 2, p["y"] + p["h"])
        end = (c["x"] + c["w"] // 2, c["y"])
        middle = lane if lane is not None else (start[1] + end[1]) // 2
        points = [start, (start[0], middle), (end[0], middle), end]
        direction = "top"

    if dashed:
        ref_dashed_line(draw, points)
    else:
        draw.line(points, fill=REF_LINE, width=3)

    ex, ey = points[-1]
    if direction == "left":
        draw.line((ex, ey, ex - 13, ey - 8), fill=REF_LINE, width=2)
        draw.line((ex, ey, ex - 13, ey + 8), fill=REF_LINE, width=2)
    elif direction == "right":
        draw.line((ex, ey, ex + 13, ey - 8), fill=REF_LINE, width=2)
        draw.line((ex, ey, ex + 13, ey + 8), fill=REF_LINE, width=2)
    else:
        draw.line((ex, ey, ex - 8, ey - 13), fill=REF_LINE, width=2)
        draw.line((ex, ey, ex + 8, ey - 13), fill=REF_LINE, width=2)


def render_reference(filename, size, layout, relations):
    image = Image.new("RGB", size, "#ffffff")
    draw = ImageDraw.Draw(image)
    metrics = ref_metrics(layout)

    for relation in relations:
        ref_connector(draw, metrics, **relation)
    for name in layout:
        draw_ref_table(draw, name, metrics[name])

    image.save(OUTPUT_DIR / filename, quality=98, dpi=(180, 180))


REF_OPERATIONAL_LAYOUT = {
    "categories": (70, 70, 800),
    "laboratories": (70, 760, 800),
    "users": (70, 1580, 800),
    "products": (1040, 150, 850),
    "batches": (2070, 70, 820),
    "entries": (2070, 700, 820),
    "departures": (2070, 1460, 820),
    "entry_details": (3060, 560, 810),
    "departure_details": (3060, 1510, 810),
    "stock_movements": (4020, 640, 880),
}

REF_SECURITY_LAYOUT = {
    "users": (60, 210, 850),
    "model_has_roles": (1080, 130, 760),
    "model_has_permissions": (1080, 690, 760),
    "roles": (2080, 120, 760),
    "role_has_permissions": (2080, 720, 760),
    "permissions": (3060, 420, 760),
}

REF_FULL_LAYOUT = {
    "categories": (50, 60, 820),
    "laboratories": (50, 690, 820),
    "users": (50, 1570, 820),
    "products": (1050, 120, 850),
    "model_has_roles": (1050, 1810, 850),
    "model_has_permissions": (1050, 2120, 850),
    "batches": (2100, 60, 830),
    "entries": (2100, 700, 830),
    "departures": (2100, 1500, 830),
    "roles": (2100, 2380, 830),
    "entry_details": (3170, 500, 820),
    "departure_details": (3170, 1480, 820),
    "role_has_permissions": (3170, 2390, 820),
    "stock_movements": (4240, 650, 900),
    "permissions": (4240, 2180, 900),
}

REF_FULL_RELATIONS = OPERATIONAL_RELATIONS + SECURITY_RELATIONS

render_reference(
    "15-diseno-base-datos-operativo.png",
    (5000, 2300),
    REF_OPERATIONAL_LAYOUT,
    OPERATIONAL_RELATIONS,
)
render_reference(
    "16-diseno-base-datos-seguridad.png",
    (3900, 1250),
    REF_SECURITY_LAYOUT,
    SECURITY_RELATIONS,
)
render_reference(
    "17-diseno-base-datos-completo.png",
    (5250, 2800),
    REF_FULL_LAYOUT,
    REF_FULL_RELATIONS,
)
