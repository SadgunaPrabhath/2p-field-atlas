import threading, webbrowser
from app import app
import uvicorn

if __name__ == "__main__":
    threading.Timer(1.6, lambda: webbrowser.open("http://127.0.0.1:8765")).start()
    uvicorn.run(app, host="127.0.0.1", port=8765)
