from app.utils.security import create_access_token, decode_token, hash_password, verify_password


def test_password_hashing_roundtrip():
    hashed = hash_password("Sup3rSecret!")
    assert hashed != "Sup3rSecret!"
    assert verify_password("Sup3rSecret!", hashed)
    assert not verify_password("wrong-password", hashed)


def test_jwt_roundtrip():
    token = create_access_token("507f1f77bcf86cd799439011", {"role": "ADMIN"})
    payload = decode_token(token)
    assert payload["sub"] == "507f1f77bcf86cd799439011"
    assert payload["role"] == "ADMIN"
    assert payload["type"] == "access"
