#!/usr/bin/env python
# -*- coding: utf-8 -*-

'''
分析合并后的Boss直聘职位数据
'''

import os
import json
from collections import Counter


def analyze_boss_data():
    """
    分析合并后的Boss直聘职位数据
    
    读取merged_boss_data.json文件，分析职位类型、薪资范围、工作经验要求等信息
    
    Returns:
        dict: 分析结果统计
    """
    # 获取当前脚本所在目录
    current_dir = os.path.dirname(os.path.abspath(__file__))
    
    # 合并后的数据文件路径
    merged_file_path = os.path.join(current_dir, 'merged_boss_data.json')
    
    # 检查文件是否存在
    if not os.path.exists(merged_file_path):
        print(f"错误: 文件 {merged_file_path} 不存在，请先运行 merge_boss_data.py")
        return None
    
    # 读取合并后的数据
    try:
        with open(merged_file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except Exception as e:
        print(f"读取文件时出错: {str(e)}")
        return None
    
    # 获取职位列表
    job_list = data['zpData']['jobList']
    total_jobs = len(job_list)
    
    print(f"\n===== Boss直聘职位数据分析 =====")
    print(f"总职位数量: {total_jobs}")
    
    # 分析职位名称
    job_names = [job['jobName'] for job in job_list]
    job_name_counter = Counter(job_names)
    print(f"\n职位类型统计 (Top 10):")
    for name, count in job_name_counter.most_common(10):
        print(f"  {name}: {count} 个 ({count/total_jobs*100:.1f}%)")
    
    # 分析薪资范围
    salary_ranges = [job['salaryDesc'] for job in job_list]
    salary_counter = Counter(salary_ranges)
    print(f"\n薪资范围统计 (Top 10):")
    for salary, count in salary_counter.most_common(10):
        print(f"  {salary}: {count} 个 ({count/total_jobs*100:.1f}%)")
    
    # 分析工作经验要求
    experiences = [job.get('jobExperience', '未指定') for job in job_list]
    exp_counter = Counter(experiences)
    print(f"\n工作经验要求统计:")
    for exp, count in exp_counter.most_common():
        print(f"  {exp}: {count} 个 ({count/total_jobs*100:.1f}%)")
    
    # 分析学历要求
    degrees = [job.get('jobDegree', '未指定') for job in job_list]
    degree_counter = Counter(degrees)
    print(f"\n学历要求统计:")
    for degree, count in degree_counter.most_common():
        print(f"  {degree}: {count} 个 ({count/total_jobs*100:.1f}%)")
    
    # 分析城市分布
    cities = [job.get('cityName', '未指定') for job in job_list]
    city_counter = Counter(cities)
    print(f"\n城市分布统计:")
    for city, count in city_counter.most_common():
        print(f"  {city}: {count} 个 ({count/total_jobs*100:.1f}%)")
    
    # 分析技能要求
    all_skills = []
    for job in job_list:
        if 'skills' in job and isinstance(job['skills'], list):
            all_skills.extend(job['skills'])
    
    skill_counter = Counter(all_skills)
    print(f"\n技能要求统计 (Top 15):")
    for skill, count in skill_counter.most_common(15):
        print(f"  {skill}: {count} 个 ({count/total_jobs*100:.1f}%)")
    
    # 返回分析结果
    analysis_result = {
        'total_jobs': total_jobs,
        'job_names': dict(job_name_counter.most_common(10)),
        'salary_ranges': dict(salary_counter.most_common(10)),
        'experiences': dict(exp_counter),
        'degrees': dict(degree_counter),
        'cities': dict(city_counter),
        'skills': dict(skill_counter.most_common(15))
    }
    
    return analysis_result


if __name__ == "__main__":
    analyze_boss_data()