
from models.user_model import User
import bcrypt
from bson.objectid import ObjectId

class UserDAO:
    def __init__(self, db):
        self.db = db["talk_med"]
        self.users = self.db["users"]


    def add_user(self, user_data):
        user = User(**user_data)
        user.password = bcrypt.hashpw(user.password.encode('utf-8'), bcrypt.gensalt())
        result = self.users.insert_one(user.to_dict())
        user._id = result.inserted_id
        return user

    def get_user(self, user_id):
        user_data = self.users.find_one({"_id": ObjectId(user_id)})
        return User(**user_data) if user_data else None

    def update_user(self, user_id, updates):
        result = self.users.update_one({"_id": ObjectId(user_id)}, {"$set": updates})
        return result.modified_count > 0

    def delete_user(self, user_id):
        result = self.users.delete_one({"_id": ObjectId(user_id)})
        return result.deleted_count > 0
    
    def find_user_by_username(self, username):
        try:
            user_data = self.users.find_one({"username": username})
            if user_data:
                return User(**user_data)
            return None
        except Exception as e:
            print(f"Error finding user by username: {e}")
            return None

    def verify_user_login(self, username, password):
        user = self.find_user_by_username(username)  # Assuming this fetches a MongoDB document
        if user and password == user.password:
        # Convert MongoDB user object to a JSON-serializable dictionary
            user_data = {
                "_id": str(user._id),  # Convert ObjectId to a string
                "fullName": user.fullName,
                "mail": user.mail,
                "username": user.username,
                "password": user.password,  # Avoid returning passwords in production
            }
            return {"status": "success", "user": user_data}
        return {"status": "failed"}

