import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import parse_cookie_text


def test_raw_devtools_cookie_header_keeps_only_core():
    raw = ("Cookie: datr=abc; dpr=2; hatch_native_auth_device=v1%3Axyz; "
           "theme=%7B%22a%22%3A1%7D; hatch_sess=sess123; hatch_vml=vml456; "
           "hatch_gw=gw789; layout_state=%7B%7D; wd=1280x800")
    out = parse_cookie_text(raw)
    assert out == {
        "hatch_sess": "sess123",
        "hatch_vml": "vml456",
        "hatch_gw": "gw789",
        "hatch_native_auth_device": "v1%3Axyz",
    }


def test_plain_cookie_string_still_works():
    assert parse_cookie_text("hatch_sess=abc; hatch_vml=def") == {
        "hatch_sess": "abc", "hatch_vml": "def"}


def test_set_cookie_attrs_are_dropped():
    out = parse_cookie_text("hatch_sess=abc; Path=/; Secure; HttpOnly; SameSite=Lax")
    assert out == {"hatch_sess": "abc"}


def test_non_core_cookies_kept_when_no_core_present():
    assert parse_cookie_text("a=1; b=2") == {"a": "1", "b": "2"}
