from fueldata.stations import GasStationInfo, pick_closest_within


def _station(station_id: str, lat: float, lng: float) -> GasStationInfo:
    return GasStationInfo(
        station_id=station_id,
        name=station_id,
        brand="X",
        street="Y",
        place="Z",
        lat=lat,
        lng=lng,
        house_number="1",
        post_code=12345,
    )


def test_pick_closest_within_accepts_near_favorite():
    home = _station("home", 50.0, 8.0)
    far = _station("far", 51.0, 9.0)
    assert pick_closest_within([home, far], 50.0001, 8.0001, 500) is home


def test_pick_closest_within_rejects_beyond_gate():
    # ~1.1 km north of 50,8
    nearish = _station("nearish", 50.01, 8.0)
    assert pick_closest_within([nearish], 50.0, 8.0, 500) is None


def test_pick_closest_within_empty():
    assert pick_closest_within([], 50.0, 8.0) is None
