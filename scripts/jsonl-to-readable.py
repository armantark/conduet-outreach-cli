#!/usr/bin/env python3
"""Turn a Cursor agent JSONL transcript into readable markdown."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

SKILL_BLOCK = re.compile(r"<manually_attached_skills>.*?</manually_attached_skills>\s*", re.S)
EXTERNAL = re.compile(r"<external_links>.*?</external_links>\s*", re.S)
SYSTEM_NOTE = re.compile(r"<system_notification.*?</system_notification>\s*", re.S)
USER_QUERY = re.compile(r"<user_query>\s*(.*?)\s*</user_query>", re.S)
TIMESTAMP = re.compile(r"<timestamp>(.*?)</timestamp>")
GOAL_OBJ = re.compile(r"<objective>\s*(.*?)\s*</objective>", re.S)
HOME = "/Users/ArmanTarkhanian1/"
REPO = "/Users/ArmanTarkhanian1/Desktop/outreach-draft-cli/"


def text_parts(content: object) -> list[str]:
    if isinstance(content, str):
        return [content]
    if not isinstance(content, list):
        return []
    out: list[str] = []
    for part in content:
        if isinstance(part, dict) and part.get("type") == "text" and isinstance(part.get("text"), str):
            out.append(part["text"])
    return out


def short_path(value: str) -> str:
    return value.replace(REPO, "").replace(HOME, "~/")


def tool_lines(content: object) -> list[str]:
    if not isinstance(content, list):
        return []
    lines: list[str] = []
    for part in content:
        if not isinstance(part, dict) or part.get("type") != "tool_use":
            continue
        name = str(part.get("name") or "tool")
        raw_input = part.get("input")
        if not isinstance(raw_input, dict):
            lines.append(name)
            continue
        if name == "AskQuestion" and isinstance(raw_input.get("questions"), list):
            title = str(raw_input.get("title") or "questions")
            lines.append(f"Asked {title}")
            for question in raw_input["questions"]:
                if not isinstance(question, dict):
                    continue
                prompt = re.sub(r"\s+", " ", str(question.get("prompt") or "").strip())
                if prompt:
                    lines.append(f"  {prompt}")
            continue
        detail = ""
        if "path" in raw_input:
            detail = short_path(str(raw_input["path"]))
        elif "command" in raw_input:
            detail = str(raw_input.get("description") or short_path(str(raw_input["command"]))).split("\n")[0]
        elif "glob_pattern" in raw_input:
            detail = str(raw_input["glob_pattern"])
        elif "pattern" in raw_input:
            detail = str(raw_input["pattern"])
        elif "search_term" in raw_input:
            term = str(raw_input["search_term"])
            if re.search(r"jordan lee", term, re.I):
                continue
            detail = term
        elif "title" in raw_input:
            detail = str(raw_input["title"])
        elif "prompt" in raw_input:
            detail = re.sub(r"\s+", " ", str(raw_input["prompt"]))[:120]
        elif "contents" in raw_input or "old_string" in raw_input:
            detail = short_path(str(raw_input.get("path") or "edit"))
        lines.append(f"{name}: {detail}" if detail else name)
    return lines


def is_harness_noise(text: str) -> bool:
    stripped = text.strip()
    if "<dynamic_tools>" in stripped:
        return True
    if stripped.startswith("Briefly inform the user about the task result"):
        return True
    if "<system_notification" in stripped:
        return True
    return False


def clean_user(text: str) -> tuple[str | None, str]:
    ts_match = TIMESTAMP.search(text)
    ts = ts_match.group(1).strip() if ts_match else None
    body = SKILL_BLOCK.sub("", text)
    body = EXTERNAL.sub("", body)
    body = SYSTEM_NOTE.sub("", body)
    queries = USER_QUERY.findall(body)
    if queries:
        return ts, "\n\n".join(q.strip() for q in queries if q.strip())
    goals = GOAL_OBJ.findall(text)
    if goals:
        return ts, "Continue goal:\n\n" + goals[0].strip()
    stripped = TIMESTAMP.sub("", body).strip()
    return ts, stripped


def render(jsonl_path: Path) -> str:
    chunks: list[str] = [
        "# Take-home thread, 24 Aug 2026",
        "",
        "Human-readable Cursor thread. Tool calls are collapsed. Harness system notes are omitted.",
        "",
    ]
    pending_tools: list[str] = []
    pending_text: list[str] = []

    def flush_assistant() -> None:
        nonlocal pending_tools, pending_text
        if not pending_text and not pending_tools:
            return
        chunks.append("### Agent")
        chunks.append("")
        if pending_text:
            chunks.append("\n\n".join(pending_text).strip())
            chunks.append("")
        if pending_tools:
            chunks.append("Tools:")
            for line in pending_tools:
                chunks.append(f"- {line}")
            chunks.append("")
        pending_tools = []
        pending_text = []

    for raw in jsonl_path.read_text(encoding="utf-8").splitlines():
        if not raw.strip():
            continue
        event = json.loads(raw)
        role = event.get("role")
        content = (event.get("message") or {}).get("content")
        if role == "user":
            flush_assistant()
            ts, body = clean_user("\n\n".join(text_parts(content)))
            if not body or is_harness_noise(body):
                continue
            chunks.append("### You")
            chunks.append("")
            chunks.append(body)
            chunks.append("")
        elif role == "assistant":
            for block in text_parts(content):
                if block.strip():
                    pending_text.append(block.strip())
            pending_tools.extend(tool_lines(content))
        else:
            flush_assistant()
    flush_assistant()
    return "\n".join(chunks).rstrip() + "\n"


def main() -> None:
    src = Path(sys.argv[1])
    dest = Path(sys.argv[2]) if len(sys.argv) > 2 else src.with_suffix(".md")
    dest.write_text(render(src), encoding="utf-8")
    print(dest)


if __name__ == "__main__":
    main()
