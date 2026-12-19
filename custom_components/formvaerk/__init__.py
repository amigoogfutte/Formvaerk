"""Formværk CAD: parametrisk 3D-tegneprogram der kører i browseren.

Al 3D-beregning sker i browseren på den enhed, appen åbnes på. Home Assistant viser kun
appens filer og gemmer projekterne som JSON-filer i /config/formvaerk/projekter/.
"""

from __future__ import annotations

import json
import logging
import os
import re
import threading
import time
from pathlib import Path

from aiohttp import web

from homeassistant.components import frontend
from homeassistant.components.http import HomeAssistantView, StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import APP_URL, DOMAIN, MAX_BODY_BYTES, PANEL_URL_PATH, STORAGE_DIR

_LOGGER = logging.getLogger(__name__)
_ID_RE = re.compile(r"^[A-Za-z0-9_-]{3,64}$")
WWW = Path(__file__).parent / "www"


class Store:
    """Projekter som én JSON-fil hver."""

    def __init__(self, path: str) -> None:
        self.dir = Path(path) / "projekter"
        self.lock = threading.Lock()

    def ensure(self) -> None:
        self.dir.mkdir(parents=True, exist_ok=True)

    def _fil(self, pid: str) -> Path:
        return self.dir / f"{pid}.json"

    def _læs(self, pid: str) -> dict | None:
        f = self._fil(pid)
        if not f.exists():
            return None
        try:
            return json.loads(f.read_text("utf-8"))
        except (OSError, ValueError):
            _LOGGER.warning("Kunne ikke læse projekt %s", pid)
            return None

    def liste(self) -> list[dict]:
        ud = []
        with self.lock:
            for f in self.dir.glob("*.json"):
                d = self._læs(f.stem)
                if not isinstance(d, dict):
                    continue
                ud.append({
                    "id": f.stem,
                    "name": d.get("name") or "Uden navn",
                    "opdateret": d.get("opdateret", 0),
                    "opdateretAf": d.get("opdateretAf", ""),
                    "ejer": d.get("ejer", ""),
                    "ejerNavn": d.get("ejerNavn", ""),
                    "thumb": d.get("thumb", "") if isinstance(d.get("thumb"), str) and len(d.get("thumb", "")) < 120_000 else "",
                    "antal": len(d.get("features") or []),
                })
        ud.sort(key=lambda x: x["opdateret"], reverse=True)
        return ud

    def hent(self, pid: str) -> dict | None:
        with self.lock:
            return self._læs(pid)

    def gem(self, pid: str, data: dict, uid: str, navn: str, basis: int | None) -> tuple[int, int]:
        """Gem projektet. Returnerer (status, opdateret). 409 hvis serverens udgave er nyere end basis."""
        with self.lock:
            gammel = self._læs(pid)
            if gammel and basis is not None and gammel.get("opdateret", 0) > basis:
                return 409, gammel.get("opdateret", 0)
            data["id"] = pid
            data["ejer"] = (gammel or {}).get("ejer") or uid
            data["ejerNavn"] = (gammel or {}).get("ejerNavn") or navn
            data["opdateret"] = max(int(time.time() * 1000), (gammel or {}).get("opdateret", 0) + 1)
            data["opdateretAf"] = navn
            tmp = self._fil(pid).with_suffix(".tmp")
            tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), "utf-8")
            os.replace(tmp, self._fil(pid))
            return 200, data["opdateret"]

    def slet(self, pid: str, uid: str, admin: bool) -> int:
        with self.lock:
            d = self._læs(pid)
            if d is None:
                return 404
            if not admin and d.get("ejer") and d.get("ejer") != uid:
                return 403
            self._fil(pid).unlink(missing_ok=True)
            return 200


class MigView(HomeAssistantView):
    url = "/api/formvaerk/mig"
    name = "api:formvaerk:mig"
    requires_auth = True

    async def get(self, request: web.Request) -> web.Response:
        u = request["hass_user"]
        return self.json({"id": u.id, "navn": u.name, "admin": u.is_admin})


class ListeView(HomeAssistantView):
    url = "/api/formvaerk/projekter"
    name = "api:formvaerk:projekter"
    requires_auth = True

    def __init__(self, hass: HomeAssistant, store: Store) -> None:
        self.hass = hass
        self.store = store

    async def get(self, request: web.Request) -> web.Response:
        return self.json({"projekter": await self.hass.async_add_executor_job(self.store.liste)})


class ProjektView(HomeAssistantView):
    url = "/api/formvaerk/projekt/{pid}"
    name = "api:formvaerk:projekt"
    requires_auth = True

    def __init__(self, hass: HomeAssistant, store: Store) -> None:
        self.hass = hass
        self.store = store

    async def get(self, request: web.Request, pid: str) -> web.Response:
        if not _ID_RE.match(pid):
            return self.json_message("Ugyldigt id", 400)
        d = await self.hass.async_add_executor_job(self.store.hent, pid)
        if d is None:
            return self.json_message("Findes ikke", 404)
        return self.json(d)

    async def put(self, request: web.Request, pid: str) -> web.Response:
        if not _ID_RE.match(pid):
            return self.json_message("Ugyldigt id", 400)
        body = await request.read()
        if len(body) > MAX_BODY_BYTES:
            return self.json_message("Projektet er for stort", 413)
        try:
            obj = json.loads(body)
        except ValueError:
            return self.json_message("Ugyldig JSON", 400)
        if not isinstance(obj, dict) or not isinstance(obj.get("projekt"), dict) or not isinstance(obj["projekt"].get("features"), list):
            return self.json_message("Forkert indhold", 400)
        basis = obj.get("basis")
        basis = int(basis) if isinstance(basis, (int, float)) else None
        u = request["hass_user"]
        status, opd = await self.hass.async_add_executor_job(self.store.gem, pid, obj["projekt"], u.id, u.name or "", basis)
        if status == 409:
            return self.json({"fejl": "nyere", "opdateret": opd}, 409)
        return self.json({"opdateret": opd})

    async def delete(self, request: web.Request, pid: str) -> web.Response:
        if not _ID_RE.match(pid):
            return self.json_message("Ugyldigt id", 400)
        u = request["hass_user"]
        status = await self.hass.async_add_executor_job(self.store.slet, pid, u.id, u.is_admin)
        if status == 403:
            return self.json_message("Kun den der lavede projektet (eller en administrator) kan slette det", 403)
        if status == 404:
            return self.json_message("Findes ikke", 404)
        return self.json({"ok": True})


class LinkView(HomeAssistantView):
    """Home Assistants adresse udefra (egen ekstern adresse eller Nabu Casa), til del-linket."""

    url = "/api/formvaerk/link"
    name = "api:formvaerk:link"
    requires_auth = True

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request) -> web.Response:
        from homeassistant.helpers.network import NoURLAvailableError, get_url

        try:
            base = get_url(self.hass, allow_internal=False, allow_ip=False)
        except NoURLAvailableError:
            base = None
        return self.json({"url": base})


class AppRedirectView(HomeAssistantView):
    """Kort adresse: /formvaerk-start → appen."""

    url = "/formvaerk-start"
    name = "formvaerk:start"
    requires_auth = False

    async def get(self, request: web.Request) -> web.Response:
        pid = request.query.get("p", "")
        if pid and _ID_RE.match(pid):
            raise web.HTTPFound(f"{APP_URL}/index.html#p-{pid}")
        raise web.HTTPFound(f"{APP_URL}/index.html")


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Sæt integrationen op."""
    store = Store(hass.config.path(STORAGE_DIR))
    await hass.async_add_executor_job(store.ensure)

    data = hass.data.setdefault(DOMAIN, {})
    if not data.get("http_registered"):
        # HTTP-ruter kan ikke fjernes igen, så de registreres kun én gang pr. opstart.
        await hass.http.async_register_static_paths([StaticPathConfig(APP_URL, str(WWW), False)])
        for view in (MigView(), ListeView(hass, store), ProjektView(hass, store), LinkView(hass), AppRedirectView()):
            hass.http.register_view(view)
        data["http_registered"] = True

    frontend.async_register_built_in_panel(
        hass,
        component_name="iframe",
        sidebar_title="Formværk",
        sidebar_icon="mdi:cube-outline",
        frontend_url_path=PANEL_URL_PATH,
        config={"url": f"{APP_URL}/index.html"},
        require_admin=False,
        update=True,
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Fjern sidepanelet."""
    frontend.async_remove_panel(hass, PANEL_URL_PATH)
    return True
