#!/usr/bin/env python3
"""复算一条路径的覆盖度。

ADR 0006：按节点去重，取最高档（1.0 / 0.5），不累加、不按首次。
这个脚本的作用只有一个：让「79.2%」这个数字可以被任何人当场重算出来。
不能重算的百分比，叫评分，不叫覆盖度。

用法：
    python 技术节点/check_coverage.py
    python 技术节点/check_coverage.py --路径 ../路径/里程碑/里程碑序列_01_团队文件共享.json
"""
import argparse
import json
import pathlib
import sys

当量 = {"S": 0.5, "M": 1, "L": 2}
此处 = pathlib.Path(__file__).resolve().parent


def 载入(路径):
    return json.loads(路径.read_text(encoding="utf-8"))


def 主(路径文件):
    池 = 载入(此处 / "技术节点池.json")
    路径 = 载入(路径文件)
    节点编号 = {n["id"] for n in 池["节点"]}

    最高档 = {}
    问题 = []
    for 里程碑 in 路径["里程碑"]:
        if "满足节点" not in 里程碑:
            问题.append(f"{里程碑['id']} 没有映射（准则 4 第三条要求至少一个节点）")
            continue
        for 条目 in 里程碑["满足节点"]:
            if 条目["节点"] not in 节点编号:
                问题.append(f"{里程碑['id']} 引用了池里不存在的节点 {条目['节点']}")
            最高档[条目["节点"]] = max(最高档.get(条目["节点"], 0), 条目["覆盖"])

    分子 = sum(最高档.values())
    分母 = len(节点编号)
    覆盖度 = 分子 / 分母 * 100 if 分母 else 0

    print(f"路径：{路径['场景']}")
    print(f"里程碑 {len(路径['里程碑'])} 条，总当量 {sum(当量[m['成本档']] for m in 路径['里程碑'])}")
    print(f"覆盖 {len(最高档)} / {分母} 个节点")
    print(f"半覆盖：{sorted(k for k, v in 最高档.items() if v < 1) or '无'}")
    print(f"未覆盖：{sorted(节点编号 - set(最高档)) or '无'}")
    print(f"覆盖度：{分子:.1f} / {分母} = {覆盖度:.1f}%")

    for p in 问题:
        print(f"[!] {p}")
    return 1 if 问题 else 0


if __name__ == "__main__":
    解析 = argparse.ArgumentParser()
    解析.add_argument("--路径", default="../路径/里程碑/里程碑序列_01_团队文件共享.json")
    sys.exit(主((此处 / 解析.parse_args().路径).resolve()))
