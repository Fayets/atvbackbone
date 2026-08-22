from datetime import datetime

from pony.orm import *

from src.db import db


class AppUser(db.Entity):
    _table_ = 'app_users'
    id = PrimaryKey(int, auto=True)
    username = Required(str, unique=True)
    password = Required(str)
    created_at = Required(datetime, default=datetime.utcnow)


class Member(db.Entity):
    _table_ = 'members'
    id = PrimaryKey(int, auto=True)
    name = Required(str, unique=True)
    initials = Required(str, max_len=3)
    role = Required(str)
    photo_url = Optional(str)
    created_at = Required(datetime, default=datetime.utcnow)

    form_template = Optional('FormTemplate')
    submissions = Set('WeeklySubmission')
    submission_pdfs = Set('WeeklySubmissionPdf')
    dailys = Set('Daily')
    role_document = Optional('RoleDocument')


class FormTemplate(db.Entity):
    _table_ = 'form_templates'
    id = PrimaryKey(int, auto=True)
    member = Required(Member, unique=True)
    title = Required(str)
    description = Optional(str)
    created_at = Required(datetime, default=datetime.utcnow)
    updated_at = Required(datetime, default=datetime.utcnow)
    questions = Set('FormQuestion')
    submissions = Set('WeeklySubmission')


class FormQuestion(db.Entity):
    _table_ = 'form_questions'
    id = PrimaryKey(int, auto=True)
    template = Required(FormTemplate)
    num = Required(str)
    question = Required(str)
    type = Required(str)
    options = Optional(Json)
    fields = Optional(Json)
    order = Required(int)
    is_fusible = Required(bool, default=False)


class WeeklySubmission(db.Entity):
    _table_ = 'weekly_submissions'
    id = PrimaryKey(int, auto=True)
    member = Required(Member)
    template = Required(FormTemplate)
    week_number = Required(int)
    month = Required(int)
    year = Required(int)
    fusible_ok = Required(bool)
    answers = Required(Json)
    submitted_at = Required(datetime, default=datetime.utcnow)

    composite_key(member, week_number, month, year)


class WeeklySubmissionPdf(db.Entity):
    _table_ = 'weekly_submission_pdfs'
    id = PrimaryKey(int, auto=True)
    member = Required(Member)
    week_number = Required(int)
    month = Required(int)
    year = Required(int)
    file_url = Required(str)
    file_name = Required(str)
    uploaded_at = Required(datetime, default=datetime.utcnow)

    composite_key(member, week_number, month, year)


class Daily(db.Entity):
    _table_ = 'dailys'
    id = PrimaryKey(int, auto=True)
    member = Required(Member)
    content = Required(str)
    date = Required(datetime, default=datetime.utcnow)


class MotherDocument(db.Entity):
    _table_ = 'mother_documents'
    id = PrimaryKey(int, auto=True)
    month = Required(int)
    year = Required(int)
    file_url = Required(str)
    file_name = Required(str)
    uploaded_at = Required(datetime, default=datetime.utcnow)
    is_current = Required(bool, default=False)

    composite_key(month, year)


class RoleDocument(db.Entity):
    _table_ = 'role_documents'
    id = PrimaryKey(int, auto=True)
    member = Required(Member, unique=True)
    file_url = Required(str)
    file_name = Required(str)
    uploaded_at = Required(datetime, default=datetime.utcnow)


class AppSetting(db.Entity):
    _table_ = 'app_settings'
    key = PrimaryKey(str)
    value = Required(str)
    updated_at = Required(datetime, default=datetime.utcnow)


class ClaudeUsageEvent(db.Entity):
    _table_ = 'claude_usage_events'
    id = PrimaryKey(int, auto=True)
    model = Required(str)
    input_tokens = Required(int, default=0)
    output_tokens = Required(int, default=0)
    cost_usd = Required(float, default=0.0)
    created_at = Required(datetime, default=datetime.utcnow)


class ClaudeBalanceConfig(db.Entity):
    _table_ = 'claude_balance_config'
    id = PrimaryKey(int, auto=True)
    balance_usd = Required(float, default=5.0)
    baseline_spent_usd = Required(float, default=0.0)
    updated_at = Required(datetime, default=datetime.utcnow)


class ClaudeAreaSystemPrompt(db.Entity):
    _table_ = 'claude_area_system_prompts'
    area = PrimaryKey(str)
    instruction = Required(str)
    updated_at = Required(datetime, default=datetime.utcnow)


class ClaudeReport(db.Entity):
    _table_ = 'claude_reports'
    id = PrimaryKey(int, auto=True)
    report_type = Required(str)
    week_number = Optional(int)
    month = Required(int)
    year = Required(int)
    title = Required(str)
    summary = Required(str)
    html_content = Required(str)
    model = Optional(str)
    input_tokens = Required(int, default=0)
    output_tokens = Required(int, default=0)
    cost_usd = Required(float, default=0.0)
    created_at = Required(datetime, default=datetime.utcnow)
