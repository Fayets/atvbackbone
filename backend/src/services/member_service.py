from fastapi import HTTPException
from pony.orm import db_session, flush

from src.models import Member
from src.schemas.member import MemberCreate, MemberOut, MemberUpdate


def _member_to_out(member: Member) -> MemberOut:
    return MemberOut(
        id=member.id,
        name=member.name,
        initials=member.initials,
        role=member.role,
        photo_url=member.photo_url,
        has_role_document=member.role_document is not None,
        created_at=member.created_at,
    )


class MemberService:
    def get_all_members(self) -> list[MemberOut]:
        with db_session:
            members = list(Member.select().order_by(Member.id))
            return [_member_to_out(m) for m in members]

    def get_member_by_id(self, member_id: int) -> MemberOut:
        with db_session:
            member = Member.get(id=member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")
            return _member_to_out(member)

    def get_member_by_name(self, name: str) -> Member | None:
        with db_session:
            return Member.get(name=name)

    def create_member(self, data: MemberCreate) -> MemberOut:
        with db_session:
            if Member.get(name=data.name):
                raise HTTPException(status_code=400, detail="Member already exists")
            member_kwargs = {
                "name": data.name,
                "initials": data.initials,
                "role": data.role,
            }
            if data.photo_url is not None:
                member_kwargs["photo_url"] = data.photo_url
            member = Member(**member_kwargs)
            flush()
            return _member_to_out(member)

    def update_member(self, member_id: int, data: MemberUpdate) -> MemberOut:
        with db_session:
            member = Member.get(id=member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")

            if data.name is not None and data.name != member.name:
                if Member.get(name=data.name):
                    raise HTTPException(status_code=400, detail="Member already exists")
                member.name = data.name
            if data.initials is not None:
                member.initials = data.initials
            if data.role is not None:
                member.role = data.role
            if data.photo_url is not None:
                member.photo_url = data.photo_url

            return _member_to_out(member)

    def delete_member(self, member_id: int) -> None:
        with db_session:
            member = Member.get(id=member_id)
            if not member:
                raise HTTPException(status_code=404, detail="Member not found")
            member.delete()
