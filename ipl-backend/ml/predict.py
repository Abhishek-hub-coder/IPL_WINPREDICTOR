import sys
import os
import json
import pandas as pd
import joblib
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import LabelEncoder

model_file = "ml_model.pkl"

def train(data_folder):
    print("Training started...")

    all_data = []

    for filename in os.listdir(data_folder):
        if filename.endswith(".json"):
            path = os.path.join(data_folder, filename)
            with open(path) as f:
                try:
                    data = json.load(f)
                    # Accept both list and single object for scenario_dataset
                    if isinstance(data, list):
                        all_data.extend(data)
                    elif isinstance(data, dict):
                        all_data.append(data)
                    else:
                        print(f"Skipping {filename}: Unsupported JSON format")
                except Exception as e:
                    print(f"Error in file {filename}: {e}")

    if not all_data:
        print("No data loaded from JSON files.")
        return

    df = pd.DataFrame(all_data)

    print("Loaded Data Columns:", df.columns.tolist())
    print("Sample Data:\n", df.head(3))

    df.dropna(inplace=True)

    # Use only the columns that exist
    available_cols = [col for col in ['teamA', 'teamB', 'remainingRuns', 'wicketFallen', 'overDone'] if col in df.columns]

    # Encode teamA and teamB if present
    le = LabelEncoder()
    for col in ['teamA', 'teamB']:
        if col in df.columns:
            df[col] = le.fit_transform(df[col])

    if 'winner' not in df.columns:
        print("'winner' column not found in dataset. Cannot train model.")
        return

    df['winner'] = le.fit_transform(df['winner'])

    X = df[available_cols]
    y = df['winner']

    if X.empty:
        print("No valid features found to train model.")
        return

    model = LogisticRegression(max_iter=1000)
    model.fit(X, y)

    joblib.dump((model, le, available_cols), model_file)
    print("Training complete. Model saved as:", model_file)

    print("Training started...")

    all_data = []

    for filename in os.listdir(data_folder):
        if filename.endswith(".json"):
            path = os.path.join(data_folder, filename)
            with open(path) as f:
                try:
                    data = json.load(f)
                    if isinstance(data, list):
                        all_data.extend(data)
                    else:
                        print(f"Skipping {filename}: JSON is not a list of objects")
                except Exception as e:
                    print(f"Error in file {filename}: {e}")

    if not all_data:
        print("No data loaded from JSON files.")
        return

    df = pd.DataFrame(all_data)

    print("Loaded Data Columns:", df.columns.tolist())
    print("Sample Data:\n", df.head(3))

    # Drop unnecessary columns
    drop_cols = ['match_id', 'result_type', 'player_of_match']
    df.drop(columns=[col for col in drop_cols if col in df.columns], inplace=True, errors='ignore')

    # Drop rows with missing values
    df.dropna(inplace=True)

    # Columns to encode
    label_cols = ['city', 'venue', 'team1', 'team2', 'toss_winner', 'toss_decision']
    available_cols = [col for col in label_cols if col in df.columns]

    le = LabelEncoder()
    for col in available_cols:
        df[col] = le.fit_transform(df[col])

    missing_cols = [col for col in label_cols if col not in df.columns]
    if missing_cols:
        print(f"Warning: Missing columns in dataset: {missing_cols}")

    # Check if 'winner' is in data
    if 'winner' not in df.columns:
        print("'winner' column not found in dataset. Cannot train model.")
        return

    df['winner'] = le.fit_transform(df['winner'])

    X = df[available_cols]
    y = df['winner']

    model = LogisticRegression(max_iter=1000)
    model.fit(X, y)

    joblib.dump((model, le, available_cols), model_file)
    print("Training complete. Model saved as:", model_file)







def predict(input_data):
    print("Prediction started...")

    if not os.path.exists(model_file):
        print("Model not found! Please train the model first.")
        return {"error": "Model not found"}

    model, le, label_cols = joblib.load(model_file)

    df_input = pd.DataFrame([input_data])

    for col in label_cols:
        if col in df_input.columns:
            try:
                df_input[col] = le.transform(df_input[col])
            except Exception as e:
                print(f"Unknown value for '{col}': {df_input[col].values[0]}, defaulting to 0")
                df_input[col] = 0
        else:
            print(f"Missing '{col}' in input, defaulting to 0")
            df_input[col] = 0

    X = df_input[label_cols]

    prob = model.predict_proba(X)[0]
    classes = model.classes_

    result = {le.inverse_transform([cls])[0]: round(p, 3) for cls, p in zip(classes, prob)}
    print("Prediction complete.")
    return result

if __name__ == "__main__":
    print("Starting script with args:", sys.argv)

    if len(sys.argv) < 2:
        print("No arguments provided.")
        sys.exit(1)

    if sys.argv[1] == "train":
        if len(sys.argv) < 3:
            print("Missing data folder path for training.")
            sys.exit(1)
        train(sys.argv[2])

    elif sys.argv[1] == "predict":
        if len(sys.argv) < 3:
            print("Missing JSON input for prediction.")
            sys.exit(1)
        try:
            input_json = json.loads(sys.argv[2])
            prediction = predict(input_json)
            print("  Result:", json.dumps(prediction))
        except Exception as e:
            print("Error parsing input JSON:", e)
