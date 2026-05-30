.PHONY: setup train register serve test simulate-drift drift pipeline mlflow-ui clean

setup:
	cd backend && python -m pip install -r requirements.txt
	npm install

mlflow-ui:
	mlflow ui --backend-store-uri sqlite:///mlflow.db --host 0.0.0.0 --port 5000

train:
	cd backend && python train.py

register:
	cd backend && python register_best_model.py

serve:
	mlflow models serve -m models:/car_price_best_model/Production --port 1234 --no-conda

test:
	python tests/test_api.py

simulate-drift:
	cd backend && python simulate_drift.py

drift:
	cd backend && python data_drift.py

pipeline: train register simulate-drift drift test
	@echo Pipeline complet execute avec succes

clean:
	rm -rf reports/*.csv reports/*.json reports/*.md reports/*.html
