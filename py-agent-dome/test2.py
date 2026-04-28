from langchain.chat_models import init_chat_model

model = init_chat_model(model='deepseek_chat', model_provider='deepseek')

result = model.invoke('你好')

print(result)



