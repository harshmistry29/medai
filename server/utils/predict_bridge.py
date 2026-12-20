import sys
import json
import os
import re
import math
import warnings
import joblib

warnings.filterwarnings("ignore", category=UserWarning, module="sklearn")

symptoms_dict = {
    'itching': 0, 'skin_rash': 1, 'nodal_skin_eruptions': 2, 'continuous_sneezing': 3,
    'shivering': 4, 'chills': 5, 'joint_pain': 6, 'stomach_pain': 7, 'acidity': 8,
    'ulcers_on_tongue': 9, 'muscle_wasting': 10, 'vomiting': 11, 'burning_micturition': 12,
    'spotting_ urination': 13, 'fatigue': 14, 'weight_gain': 15, 'anxiety': 16,
    'cold_hands_and_feets': 17, 'mood_swings': 18, 'weight_loss': 19, 'restlessness': 20,
    'lethargy': 21, 'patches_in_throat': 22, 'irregular_sugar_level': 23, 'cough': 24,
    'high_fever': 25, 'sunken_eyes': 26, 'breathlessness': 27, 'sweating': 28,
    'dehydration': 29, 'indigestion': 30, 'headache': 31, 'yellowish_skin': 32,
    'dark_urine': 33, 'nausea': 34, 'loss_of_appetite': 35, 'pain_behind_the_eyes': 36,
    'back_pain': 37, 'constipation': 38, 'abdominal_pain': 39, 'diarrhoea': 40,
    'mild_fever': 41, 'yellow_urine': 42, 'yellowing_of_eyes': 43, 'acute_liver_failure': 44,
    'fluid_overload': 45, 'swelling_of_stomach': 46, 'swelled_lymph_nodes': 47, 'malaise': 48,
    'blurred_and_distorted_vision': 49, 'phlegm': 50, 'throat_irritation': 51,
    'redness_of_eyes': 52, 'sinus_pressure': 53, 'runny_nose': 54, 'congestion': 55,
    'chest_pain': 56, 'weakness_in_limbs': 57, 'fast_heart_rate': 58,
    'pain_during_bowel_movements': 59, 'pain_in_anal_region': 60, 'bloody_stool': 61,
    'irritation_in_anus': 62, 'neck_pain': 63, 'dizziness': 64, 'cramps': 65,
    'bruising': 66, 'obesity': 67, 'swollen_legs': 68, 'swollen_blood_vessels': 69,
    'puffy_face_and_eyes': 70, 'enlarged_thyroid': 71, 'brittle_nails': 72,
    'swollen_extremeties': 73, 'excessive_hunger': 74, 'extra_marital_contacts': 75,
    'drying_and_tingling_lips': 76, 'slurred_speech': 77, 'knee_pain': 78,
    'hip_joint_pain': 79, 'muscle_weakness': 80, 'stiff_neck': 81, 'swelling_joints': 82,
    'movement_stiffness': 83, 'spinning_movements': 84, 'loss_of_balance': 85,
    'unsteadiness': 86, 'weakness_of_one_body_side': 87, 'loss_of_smell': 88,
    'bladder_discomfort': 89, 'foul_smell_of urine': 90, 'continuous_feel_of_urine': 91,
    'passage_of_gases': 92, 'internal_itching': 93, 'toxic_look_(typhos)': 94,
    'depression': 95, 'irritability': 96, 'muscle_pain': 97, 'altered_sensorium': 98,
    'red_spots_over_body': 99, 'belly_pain': 100, 'abnormal_menstruation': 101,
    'dischromic _patches': 102, 'watering_from_eyes': 103, 'increased_appetite': 104,
    'polyuria': 105, 'family_history': 106, 'mucoid_sputum': 107, 'rusty_sputum': 108,
    'lack_of_concentration': 109, 'visual_disturbances': 110,
    'receiving_blood_transfusion': 111, 'receiving_unsterile_injections': 112,
    'coma': 113, 'stomach_bleeding': 114, 'distention_of_abdomen': 115,
    'history_of_alcohol_consumption': 116, 'fluid_overload.1': 117, 'blood_in_sputum': 118,
    'prominent_veins_on_calf': 119, 'palpitations': 120, 'painful_walking': 121,
    'pus_filled_pimples': 122, 'blackheads': 123, 'scurring': 124, 'skin_peeling': 125,
    'silver_like_dusting': 126, 'small_dents_in_nails': 127, 'inflammatory_nails': 128,
    'blister': 129, 'red_sore_around_nose': 130, 'yellow_crust_ooze': 131
}

diseases_list = {
    15: 'Fungal infection', 4: 'Allergy', 16: 'GERD', 9: 'Chronic cholestasis',
    14: 'Drug Reaction', 33: 'Peptic ulcer disease', 1: 'AIDS', 12: 'Diabetes',
    17: 'Gastroenteritis', 6: 'Bronchial Asthma', 23: 'Hypertension', 30: 'Migraine',
    7: 'Cervical spondylosis', 32: 'Paralysis (brain hemorrhage)', 28: 'Jaundice',
    29: 'Malaria', 8: 'Chicken pox', 11: 'Dengue', 37: 'Typhoid', 40: 'hepatitis A',
    19: 'Hepatitis B', 20: 'Hepatitis C', 21: 'Hepatitis D', 22: 'Hepatitis E',
    3: 'Alcoholic hepatitis', 36: 'Tuberculosis', 10: 'Common Cold', 34: 'Pneumonia',
    13: 'Dimorphic hemmorhoids(piles)', 18: 'Heart attack', 39: 'Varicose veins',
    26: 'Hypothyroidism', 24: 'Hyperthyroidism', 25: 'Hypoglycemia', 31: 'Osteoarthristis',
    5: 'Arthritis', 0: '(vertigo) Paroymsal Positional Vertigo', 2: 'Acne',
    38: 'Urinary tract infection', 35: 'Psoriasis', 27: 'Impetigo'
}


def normalize_symptom_key(raw):
    """Canonicalizes whitespace/underscores/case so dataset typos like 'spotting_ urination' match cleanly."""
    cleaned = str(raw or "").strip().lower()
    cleaned = re.sub(r'[\s_]+', '_', cleaned)
    return cleaned


NORMALIZED_SYMPTOMS_INDEX = {
    normalize_symptom_key(k): (idx, k)
    for k, idx in symptoms_dict.items()
}

_CACHED_MODEL = None


def load_model():
    global _CACHED_MODEL
    if _CACHED_MODEL is not None:
        return _CACHED_MODEL

    base_dir = os.path.dirname(os.path.abspath(__file__))
    model_path = os.path.join(base_dir, '..', 'data', 'svc.pkl')
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model file not found at {model_path}")

    _CACHED_MODEL = joblib.load(model_path)
    return _CACHED_MODEL


def softmax_scores(raw_scores, temperature=1.0):
    scores = [float(s) / temperature for s in raw_scores]
    max_s = max(scores)
    exps = [math.exp(s - max_s) for s in scores]
    total = sum(exps) or 1.0
    return [e / total for e in exps]


def resolve_symptom(symptom):
    if symptom in symptoms_dict:
        return symptoms_dict[symptom], symptom
    norm = normalize_symptom_key(symptom)
    if norm in NORMALIZED_SYMPTOMS_INDEX:
        return NORMALIZED_SYMPTOMS_INDEX[norm]
    return None, None


def predict(symptoms, svc=None, top_k=3):
    try:
        model = svc if svc is not None else load_model()
        input_vector = [0.0] * len(symptoms_dict)
        matched = []
        unmatched = []

        for s in symptoms:
            idx, canonical = resolve_symptom(s)
            if idx is not None:
                input_vector[idx] = 1.0
                if canonical not in matched:
                    matched.append(canonical)
            else:
                unmatched.append(str(s).strip())

        if not matched:
            return {
                "success": False,
                "error": "None of the provided symptoms matched the diagnostic model.",
                "unmatched_symptoms": unmatched
            }

        prediction_index = int(model.predict([input_vector])[0])
        primary_disease = str(diseases_list.get(prediction_index, "Unknown Disease")).strip()

        top_predictions = []
        if hasattr(model, "predict_proba") and getattr(model, "probability", False):
            probs = [float(p) for p in model.predict_proba([input_vector])[0]]
            classes = [int(c) for c in model.classes_]
            ranked = sorted(zip(classes, probs), key=lambda pair: pair[1], reverse=True)[:top_k]
            for cls_idx, prob in ranked:
                top_predictions.append({
                    "disease": str(diseases_list.get(cls_idx, "Unknown Disease")).strip(),
                    "confidence": round(prob * 100, 1)
                })
        elif hasattr(model, "decision_function"):
            decision = model.decision_function([input_vector])[0]
            # Multi-class SVC returns a 1D array aligned with model.classes_
            if hasattr(decision, "__len__"):
                scores = [float(x) for x in decision]
                probs = softmax_scores(scores, temperature=1.0)
                classes = [int(c) for c in model.classes_]
                ranked = sorted(zip(classes, probs), key=lambda pair: pair[1], reverse=True)
                # Ensure predicted label appears first even on ties
                ranked_top = ranked[:top_k]
                if not any(cls_idx == prediction_index for cls_idx, _ in ranked_top):
                    matched_pair = next((p for p in ranked if p[0] == prediction_index), (prediction_index, 0.0))
                    ranked_top = [matched_pair] + ranked_top[: max(0, top_k - 1)]
                for cls_idx, prob in ranked_top:
                    top_predictions.append({
                        "disease": str(diseases_list.get(cls_idx, "Unknown Disease")).strip(),
                        "confidence": round(prob * 100, 1)
                    })

        if not top_predictions:
            top_predictions = [{"disease": primary_disease, "confidence": 0.0}]

        primary_confidence = next(
            (item["confidence"] for item in top_predictions if item["disease"].lower() == primary_disease.lower()),
            top_predictions[0]["confidence"]
        )

        # Cap displayed confidence conservatively when only 1 symptom is entered
        if len(matched) == 1 and primary_confidence > 55:
            scale = 55.0 / primary_confidence
            for item in top_predictions:
                item["confidence"] = round(item["confidence"] * scale, 1)
            primary_confidence = top_predictions[0]["confidence"]

        return {
            "success": True,
            "disease": primary_disease,
            "confidence": primary_confidence,
            "top_predictions": top_predictions,
            "matched_symptoms": matched,
            "unmatched_symptoms": unmatched
        }
    except Exception as e:
        return {"success": False, "error": str(e)}


def serve():
    """Persistent stdin/stdout JSON-lines worker that keeps svc.pkl hot in memory."""
    try:
        svc = load_model()
        sys.stdout.write(json.dumps({"ready": True}) + "\n")
        sys.stdout.flush()
    except Exception as e:
        sys.stdout.write(json.dumps({"ready": False, "error": str(e)}) + "\n")
        sys.stdout.flush()
        return

    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue

        req_id = None
        try:
            payload = json.loads(line)
            req_id = payload.get("id")
            if payload.get("cmd") == "ping":
                resp = {"id": req_id, "ok": True}
            else:
                symptoms = [str(s).strip() for s in payload.get("symptoms", []) if str(s).strip()]
                if not symptoms:
                    resp = {"id": req_id, "success": False, "error": "No symptoms provided"}
                else:
                    resp = {"id": req_id, **predict(symptoms, svc)}
        except Exception as e:
            resp = {"id": req_id, "success": False, "error": str(e)}

        sys.stdout.write(json.dumps(resp) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    try:
        if len(sys.argv) > 1 and sys.argv[1] == "--serve":
            serve()
        elif len(sys.argv) > 1:
            input_symptoms = [s.strip() for s in sys.argv[1].split(',') if s.strip()]
            result = predict(input_symptoms)
            json_blob = json.dumps(result)
            sys.stdout.write(f"BRIDGE_START{json_blob}BRIDGE_END")
            sys.stdout.flush()
        else:
            json_blob = json.dumps({"success": False, "error": "No symptoms provided"})
            sys.stdout.write(f"BRIDGE_START{json_blob}BRIDGE_END")
            sys.stdout.flush()
    except Exception as e:
        json_blob = json.dumps({"success": False, "error": f"Fatal bridge error: {str(e)}"})
        sys.stdout.write(f"BRIDGE_START{json_blob}BRIDGE_END")
        sys.stdout.flush()
