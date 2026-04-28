#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
Boss直聘职位搜索命令行工具

使用方法：
python boss_cli.py --query "前端开发" --city 101020100 --page 1 --size 10

参数说明：
--query: 搜索关键词，必填
--city: 城市代码，默认为上海(101020100)
--page: 页码，默认为1
--size: 每页数量，默认为15
--save: 保存结果到文件，可选，指定文件名

城市代码参考：
北京: 101010100
上海: 101020100
广州: 101280100
深圳: 101280600
杭州: 101210100
"""

import argparse
import json
import os
import sys

# 添加项目根目录到系统路径
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# 导入get_boss模块
from utils.get_boss import get_boss_jobs


def parse_arguments():
    """
    解析命令行参数
    
    :return: 解析后的参数
    """
    parser = argparse.ArgumentParser(description="Boss直聘职位搜索命令行工具")
    
    # 添加参数
    parser.add_argument("--query", type=str, required=True, help="搜索关键词，如'前端开发'")
    parser.add_argument("--city", type=str, default="101020100", help="城市代码，默认为上海(101020100)")
    parser.add_argument("--page", type=int, default=1, help="页码，默认为1")
    parser.add_argument("--size", type=int, default=15, help="每页数量，默认为15")
    parser.add_argument("--save", type=str, help="保存结果到指定文件")
    
    return parser.parse_args()


def main():
    """
    主函数
    """
    # 解析命令行参数
    args = parse_arguments()
    
    print(f"正在搜索: {args.query}")
    print(f"城市代码: {args.city}")
    print(f"页码: {args.page}")
    print(f"每页数量: {args.size}")
    print("正在获取数据...\n")
    
    # 获取职位列表
    result = get_boss_jobs(
        query=args.query,
        city_code=args.city,
        page=args.page,
        page_size=args.size
    )
    
    if result:
        # 检查返回数据结构
        if 'zpData' in result and 'jobList' in result['zpData']:
            job_list = result['zpData']['jobList']
            total_count = result['zpData'].get('totalCount', 0)
            
            print(f"共找到 {total_count} 个职位，当前页显示 {len(job_list)} 条")
            
            # 打印职位信息
            for i, job in enumerate(job_list, 1):
                print(f"\n职位 {i}:")
                print(f"  职位名称: {job.get('jobName', '未知')}")
                print(f"  公司名称: {job.get('brandName', '未知')}")
                print(f"  薪资范围: {job.get('salaryDesc', '未知')}")
                print(f"  工作地点: {job.get('cityName', '未知')}")
                print(f"  工作经验: {job.get('experienceName', '未知')}")
                print(f"  学历要求: {job.get('degreeName', '未知')}")
                
                # 打印职位描述（如果有）
                job_desc = job.get('jobDesc', '')
                if job_desc:
                    # 限制显示长度
                    if len(job_desc) > 100:
                        job_desc = job_desc[:100] + "..."
                    print(f"  职位描述: {job_desc}")
            
            # 保存到文件
            if args.save:
                with open(args.save, 'w', encoding='utf-8') as f:
                    json.dump(result, f, ensure_ascii=False, indent=2)
                print(f"\n结果已保存到文件: {args.save}")
        else:
            print("返回数据结构不符合预期")
            print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print("获取职位列表失败")


if __name__ == "__main__":
    main()