#!/usr/bin/env python3
"""Render ECS task definition skeletons with account/region/image substitutions."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


def render(text: str, account: str, region: str, api_image: str | None, web_image: str | None) -> str:
    out = (
        text.replace("ACCOUNT_ID", account)
        .replace("REGION", region)
    )
    if api_image:
        # Replace default image URI in api skeleton
        out = out.replace(
            f"{account}.dkr.ecr.{region}.amazonaws.com/bitajo-api:staging",
            api_image,
        )
        # Also handle still-templated form if file was not pre-substituted
        out = out.replace(
            "ACCOUNT_ID.dkr.ecr.REGION.amazonaws.com/bitajo-api:staging",
            api_image,
        )
    if web_image:
        out = out.replace(
            f"{account}.dkr.ecr.{region}.amazonaws.com/bitajo-web:staging",
            web_image,
        )
        out = out.replace(
            "ACCOUNT_ID.dkr.ecr.REGION.amazonaws.com/bitajo-web:staging",
            web_image,
        )
    return out


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--account", required=True)
    parser.add_argument("--region", required=True)
    parser.add_argument("--api-image", default=None)
    parser.add_argument("--web-image", default=None)
    parser.add_argument("--out-dir", required=True)
    parser.add_argument(
        "--src-dir",
        default=str(Path(__file__).resolve().parent),
    )
    args = parser.parse_args()

    src = Path(args.src_dir)
    out = Path(args.out_dir)
    out.mkdir(parents=True, exist_ok=True)

    for name, image in (
        ("ecs-task-api.json", args.api_image),
        ("ecs-task-web.json", args.web_image),
    ):
        raw = (src / name).read_text()
        rendered = render(
            raw,
            account=args.account,
            region=args.region,
            api_image=image if name.startswith("ecs-task-api") else None,
            web_image=image if name.startswith("ecs-task-web") else None,
        )
        # Validate JSON
        json.loads(rendered)
        (out / name).write_text(rendered)
        print(f"wrote {out / name}")


if __name__ == "__main__":
    main()
