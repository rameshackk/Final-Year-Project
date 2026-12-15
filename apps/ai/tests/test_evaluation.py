from app.evaluation.harness import build_population, run, wilson_lower, gini


def test_wilson_lower_bound_known_value():
    assert abs(wilson_lower(9, 10) - 0.5958) < 1e-3


def test_gini_extremes():
    assert gini([1, 1, 1, 1]) == 0.0
    assert gini([0, 0, 0, 10]) > 0.7


def test_population_has_injected_fraud():
    pop = build_population(200, seed=1)
    assert sum(u.kind == "colluder" for u in pop.users) > 0
    assert sum(u.kind == "fake_credential" for u in pop.users) > 0


def test_full_pipeline_beats_embeddings_only_on_completion():
    res = run(200, seeds=1, out_root=None, figures=False, prefer_minilm=False)
    s = res["systems"]
    assert s["B4"]["completion_rate"] > s["B2"]["completion_rate"]
    assert s["B2"]["ndcg@10"] > s["B1"]["ndcg@10"]
