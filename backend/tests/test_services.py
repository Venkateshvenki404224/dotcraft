import pytest
from app.database.store import Store
from app.models.schemas import Costs
from app.services.costs import calculate


def test_cost_calculations():
    cfg = Costs(
        paper=2,
        bw_print=1,
        black_print=4,
        colour_print=10,
        cover_print=20,
        binding=10,
        packaging=5,
        pens=0,
        labour=10,
        shipping=20,
        wastage=10,
        gst=18,
        activity_pages=5,
        colour_pages=2,
        instruction_pages=1,
        selling_price=300,
        quantity=10,
    )
    result = calculate(cfg)
    direct = 9 * 2 + 5 * 4 + 1 + 2 * 10 + 20 + 10 + 5 + 10
    unit = (direct * 1.1 + 20) * 1.18
    assert result["cost_per_book"] == round(unit, 2)
    assert result["total_cost"] == round(unit * 10, 2)
    assert result["gross_profit"] == round((300 - unit) * 10, 2)
    assert result["white"]["cost_per_book"] < result["black"]["cost_per_book"]
    assert calculate(cfg.model_copy(update={"selling_price": 0}))["margin"] == 0


def test_sqlite_persistence(tmp_path, project):
    path = tmp_path / "store.sqlite3"
    store = Store(path)
    saved = store.save(project)
    id = saved["id"]
    reopened = Store(path)
    assert reopened.get(id)["mosaic"] == project["mosaic"]
    reopened.save(saved | {"name": "Renamed", "progress": [1, 2]})
    assert store.get(id)["name"] == "Renamed" and store.get(id)["progress"] == [1, 2]
    store.record_export(id, "template.pdf")
    assert store.history(id)[0]["format"] == "template.pdf"
    book = store.save({"name": "A book", "project_ids": [id]}, "books")
    assert store.get(book["id"], "books")["project_ids"] == [id]
    store.delete(id)
    with pytest.raises(KeyError):
        store.get(id)


def test_atomic_updates_reject_stale_progress(tmp_path, project):
    from app.database.store import RevisionConflict

    store = Store(tmp_path / "atomic.sqlite3")
    store.save(project | {"revision": "new"})
    store.patch(project["id"], {"name": "Updated name"})
    store.patch(project["id"], {"progress": [1]}, "new")
    assert store.get(project["id"])["name"] == "Updated name"
    with pytest.raises(RevisionConflict):
        store.patch(project["id"], {"progress": [2]}, "old")
    assert store.get(project["id"])["progress"] == [1]
