#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
测试Boss直聘职位列表获取功能
"""

import sys
import os
import json

# 添加项目根目录到系统路径
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# 导入get_boss模块
from utils.get_boss import get_boss_jobs


def test_get_jobs():
    """
    测试获取职位列表功能
    """
    print("开始测试获取Boss直聘职位列表...")
    
    # 测试不同职位关键词
    test_keywords = ["前端开发工程师", "Python开发", "AI工程师"]
    pages_to_fetch = [6,17,18,19,20]
    
    # 确保bossData目录存在
    bossdata_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "bossData")
    if not os.path.exists(bossdata_dir):
        os.makedirs(bossdata_dir)
    
    for page in pages_to_fetch:
        print(f"\n正在获取 第 {page} 页数据...")
        result = get_boss_jobs(query='前端开发工程师', page=page, page_size=15)

        # 保存数据到bossData目录
        # 使用关键词和页码创建文件名
        file_path = os.path.join(bossdata_dir, f"boss_page_{page}.json")
        with open(file_path, "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        print(f"数据已保存到: {file_path}")

if __name__ == "__main__":
    test_get_jobs()