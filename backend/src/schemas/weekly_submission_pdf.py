from datetime import datetime

from pydantic import BaseModel, ConfigDict


class WeeklySubmissionPdfOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    member_id: int
    member_name: str
    week_number: int
    month: int
    year: int
    file_url: str
    file_name: str
    uploaded_at: datetime
