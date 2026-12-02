def list_books(arguments, context):
    return list(context["catalogue"].titles)


TOOLS = {"list_books": list_books}
