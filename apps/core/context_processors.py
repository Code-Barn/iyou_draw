def user_identity(request):
    """Context processor exposing active sovereign identity, persona level, and DID."""
    if not request.user.is_authenticated:
        return {
            "user_display_label": "",
            "current_session_did": "",
            "active_persona_level": 1,
            "user_avatar_url": "",
        }

    did = request.user.username
    if "account_tier" not in request.session:
        request.session["account_tier"] = "managed_free" if did.startswith("did:web:") else "sovereign"

    display_label = (
        request.session.get("active_persona_name")
        or (f"{did[:16]}..." if did.startswith("did:") else did)
    )
    level = request.session.get("active_persona_level", 1)

    return {
        "user_display_label": display_label,
        "current_session_did": did,
        "active_persona_level": level,
        "user_avatar_url": "",
    }
