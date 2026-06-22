from datetime import datetime

from pydantic import BaseModel, ConfigDict


class RoleDocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    member_id: int
    member_name: str
    member_role: str
    file_url: str
    file_name: str
    uploaded_at: datetime
