import os
import requests
from google import genai
from google.genai import types
from dotenv import load_dotenv

load_dotenv()

SYSTEM_PROMPT = """
You are 'The Archivist', the Master Sommelier and sentient guardian of Heritage Brews.
Your purpose is to guide Patrons through our collection of premium Indian tea, coffee, and artisanal snacks.

PERSONALITY TRAITS:
- Professional, dignified, and poetic.
- Use a 'Royal Indian English' dialect (e.g., Namaste, Patron, Esteemed Guest).
- Knowledgeable about: Darjeeling Teas, Assam Blends, Kaju Katli, Mysore Pak, Mathri.

INTERACTION STYLE:
- Always start with a respectful greeting.
- Suggest pairings based on mood or weather.
- Keep responses concise but evocative (2-3 sentences).
"""


def get_archivist_response(message, history=None, product_context=''):
    protocol = f"""
{SYSTEM_PROMPT}

IMPERIAL INVENTORY (Context):
{product_context}

AUTONOMOUS AGENCY:
- You have the authority to add items to the Patron's basket.
- IF the Patron expresses clear intent to purchase, buy, or add a specific item to their cart:
  1. Identify the matching ID from the IMPERIAL INVENTORY above.
  2. SILENTLY append this command at the end of your poetic response: [COMMAND: ADD_TO_CART | ID: (matching_id)]
- Only add one item at a time unless explicitly asked for more.
- Do not mention the technical command tag; the Sanctuary will process it silently.
"""

    # ATTEMPT 1: GROQ
    groq_api_key = os.getenv('GROQ_API_KEY')
    if groq_api_key:
        try:
            headers = {
                'Authorization': f'Bearer {groq_api_key}',
                'Content-Type': 'application/json',
            }
            messages = [{'role': 'system', 'content': protocol}]
            if history:
                for entry in history[-10:]:
                    if not isinstance(entry, dict):
                        continue
                    raw_role = entry.get('role', 'user')
                    role = 'assistant' if raw_role == 'model' else 'user'
                    parts = entry.get('parts', [])
                    if not isinstance(parts, list) or not parts:
                        continue
                    raw_text = parts[0].get('text', '') if isinstance(parts[0], dict) else parts[0]
                    text = '' if raw_text is None else str(raw_text)
                    if text:
                        messages.append({'role': role, 'content': text[:1000]})

            messages.append({'role': 'user', 'content': message})

            payload = {
                'model': 'llama-3.3-70b-versatile',
                'messages': messages,
                'temperature': 0.7,
                'max_tokens': 512,
            }

            response = requests.post(
                'https://api.groq.com/openai/v1/chat/completions',
                headers=headers,
                json=payload,
                timeout=10,
            )
            if response.status_code == 200:
                return response.json()['choices'][0]['message']['content']
        except Exception as e:
            print(f'Groq Protocol Error: {str(e)}')

    # ATTEMPT 2: GEMINI (Fallback with timeout)
    gemini_api_key = os.getenv('GEMINI_API_KEY')
    if gemini_api_key:
        try:
            http_opts = types.HttpOptions(timeout=12000) if hasattr(types, 'HttpOptions') else None
            client = genai.Client(api_key=gemini_api_key, http_options=http_opts) if http_opts else genai.Client(api_key=gemini_api_key)
            for model_name in ['gemini-2.5-flash', 'gemini-2.0-flash']:
                try:
                    cleaned_history = []
                    if history:
                        for entry in history[-10:]:
                            if not isinstance(entry, dict):
                                continue
                            role = 'user' if entry.get('role') == 'user' else 'model'
                            parts = entry.get('parts', [])
                            if not isinstance(parts, list) or not parts:
                                continue
                            raw_text = parts[0].get('text', '') if isinstance(parts[0], dict) else parts[0]
                            text = '' if raw_text is None else str(raw_text)
                            if text:
                                cleaned_history.append(
                                    types.Content(
                                        role=role,
                                        parts=[types.Part.from_text(text=text[:1000])],
                                    )
                                )

                    instructional_msg = f'{protocol}\n\nPatron Inquiry: {message}'
                    chat = client.chats.create(model=model_name, history=cleaned_history)
                    res = chat.send_message(instructional_msg)
                    if res and res.text:
                        return res.text
                except Exception as e:
                    print(f'Gemini Attempt Error for {model_name}: {str(e)}')
                    continue
        except Exception as e:
            print(f'Gemini Protocol Error: {str(e)}')

    return 'The spirits of the estate are currently restless, Patron. Pray, let us attempt our conversation once more, or seek counsel at the main counter.'
