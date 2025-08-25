class User:
    def __init__(self, _id=None,fullName=None,mail=None, username=None, password=None, **kwargs):
        self._id = _id
        self.fullName = fullName
        self.mail = mail
        self.fullName = fullName
        self.username = username
        self.password = password

        # Capture any additional fields dynamically
        self.additional_fields = kwargs

    def to_dict(self):
        # Convert the core fields to a dictionary
        user_dict = {
            "_id": str(self._id) if self._id else None,
            "fullName": self.fullName,
            "mail": self.mail,
            "username": self.username,
        }
        # Include any additional fields
        user_dict.update(self.additional_fields)
        return user_dict
