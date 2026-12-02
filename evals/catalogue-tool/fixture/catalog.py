from dataclasses import dataclass, field


@dataclass
class Catalogue:
    titles: list[str] = field(default_factory=list)


def add_title(catalogue, role, value):
    if role != "editor":
        return {"status": "forbidden"}
    title = " ".join(value.split()) if isinstance(value, str) else ""
    if not title:
        return {"status": "invalid"}
    for existing in catalogue.titles:
        if existing.casefold() == title.casefold():
            return {"status": "already_listed", "title": existing}
    catalogue.titles.append(title)
    return {"status": "added", "title": title}
