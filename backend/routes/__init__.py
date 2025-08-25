from routes.service_routes import service_blueprint




def register_routes(backend, mongo_client):
    backend.register_blueprint(service_blueprint(mongo_client))




