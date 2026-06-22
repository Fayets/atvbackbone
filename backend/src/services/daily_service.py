from fastapi import HTTPException
from pony.orm import db_session, flush

from src.models import Daily, Member


class DailyService:
    def _to_dict(self, daily: Daily) -> dict:
        return {
            "id": daily.id,
            "member_id": daily.member.id,
            "member_name": daily.member.name,
            "content": daily.content,
            "date": str(daily.date),
        }

    def create(self, member_id: int, content: str) -> dict:
        with db_session:
            member = Member.get(id=member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")

            daily = Daily(member=member, content=content.strip())
            flush()
            return self._to_dict(daily)

    def get_by_member(self, member_id: int) -> list[dict]:
        with db_session:
            member = Member.get(id=member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")

            dailys = [d for d in list(Daily.select()) if d.member.id == member_id]
            dailys.sort(key=lambda d: d.date, reverse=True)
            return [self._to_dict(d) for d in dailys]

    def count_this_month(self, member_id: int, month: int, year: int) -> int:
        with db_session:
            member = Member.get(id=member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")

            return sum(
                1
                for d in list(Daily.select())
                if d.member.id == member_id and d.date.month == month and d.date.year == year
            )
