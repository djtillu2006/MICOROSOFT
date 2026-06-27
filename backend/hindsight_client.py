import os
import httpx
from typing import List, Dict, Any
import json

class HindsightClient:
    """Client for interacting with Hindsight Cloud"""
    def __init__(self, api_key: str, base_url: str = "https://api.hindsight.vectorize.io"):
        self.api_key = api_key
        self.base_url = base_url
        self.client = httpx.AsyncClient(
            base_url=base_url,
            headers={"Authorization": f"Bearer {api_key}"}
        )
    
    async def retain(self, bank_id: str, memory_content: str, metadata: Dict[str, Any] = None):
        """Store a new memory in Hindsight"""
        try:
            payload = {
                "items": [
                    {
                        "content": memory_content,
                        "metadata": metadata or {}
                    }
                ]
            }
            response = await self.client.post(
                f"/v1/default/banks/{bank_id}/memories",
                json=payload
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Error retaining memory: {e}")
            return None
    
    async def recall(self, bank_id: str, query: str):
        """Recall relevant memories from Hindsight"""
        try:
            payload = {
                "query": query
            }
            response = await self.client.post(
                f"/v1/default/banks/{bank_id}/memories/recall",
                json=payload
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Error recalling memory: {e}")
            return None
    
    async def close(self):
        """Close the HTTP client"""
        await self.client.aclose()

def get_hindsight_client():
    """Get Hindsight client from environment variables"""
    api_key = os.getenv("HINDSIGHT_API_KEY")
    if not api_key:
        return None
    return HindsightClient(api_key)

def format_findings_for_memory(findings: List[Dict[str, Any]]) -> str:
    """Format findings to store in Hindsight memory"""
    return json.dumps(findings, indent=2)
