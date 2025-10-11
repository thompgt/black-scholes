import ast,sys
p='backend/main.py'
with open(p,'r',encoding='utf-8') as f:
    src=f.read()
try:
    ast.parse(src)
    print('SYNTAX_OK')
except Exception as e:
    print('SYNTAX_ERROR',e)
    sys.exit(1)
