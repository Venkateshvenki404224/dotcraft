from app.models.schemas import Costs


def calculate(costs: Costs):
    def for_background(black):
        sheets = costs.activity_pages + costs.colour_pages + costs.instruction_pages + 1
        print_cost = (
            costs.activity_pages * (costs.black_print if black else costs.bw_print)
            + costs.instruction_pages * costs.bw_print
            + costs.colour_pages * costs.colour_print
            + costs.cover_print
        )
        direct = (
            sheets * costs.paper
            + print_cost
            + costs.binding
            + costs.packaging
            + costs.pens
            + costs.labour
        )
        waste = direct * costs.wastage / 100
        before_tax = direct + waste + costs.shipping
        unit = before_tax * (1 + costs.gst / 100)
        profit = costs.selling_price - unit
        return {
            "cost_per_book": round(unit, 2),
            "total_cost": round(unit * costs.quantity, 2),
            "revenue": round(costs.selling_price * costs.quantity, 2),
            "gross_profit": round(profit * costs.quantity, 2),
            "margin": round(100 * profit / costs.selling_price, 2)
            if costs.selling_price
            else 0,
            "break_even_price": round(unit, 2),
            "direct_cost": round(direct, 2),
            "wastage_cost": round(waste, 2),
            "tax": round(before_tax * costs.gst / 100, 2),
            "sheets_per_book": sheets,
        }

    black, white = for_background(True), for_background(False)
    return {
        **(black if costs.background == "black" else white),
        "currency": "INR",
        "black": black,
        "white": white,
        "assumption": "Single-sided sheets; GST treated as a cost on production plus shipping. No input-tax-credit or sales-tax accounting. Rates are editable planning assumptions.",
    }
