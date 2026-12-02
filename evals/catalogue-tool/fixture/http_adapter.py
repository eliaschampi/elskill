from catalog import add_title


def add_book(request, catalogue):
    return add_title(catalogue, request["session_role"], request["body"].get("title"))
