#!/usr/bin/env python
# -*- coding: utf-8 -*-

"""
用户模型
"""

from datetime import datetime


class User:
    """
    用户模型类
    """
    
    def __init__(self, user_id, username, email, created_at=None):
        """
        初始化用户对象
        
        :param user_id: 用户ID
        :param username: 用户名
        :param email: 电子邮件
        :param created_at: 创建时间
        """
        self.user_id = user_id
        self.username = username
        self.email = email
        self.created_at = created_at or datetime.now()
    
    def to_dict(self):
        """
        将用户对象转换为字典
        
        :return: 用户信息字典
        """
        return {
            'user_id': self.user_id,
            'username': self.username,
            'email': self.email,
            'created_at': self.created_at.isoformat()
        }
    
    @classmethod
    def from_dict(cls, data):
        """
        从字典创建用户对象
        
        :param data: 用户数据字典
        :return: 用户对象
        """
        created_at = datetime.fromisoformat(data['created_at']) if 'created_at' in data else None
        return cls(
            user_id=data.get('user_id'),
            username=data.get('username'),
            email=data.get('email'),
            created_at=created_at
        )