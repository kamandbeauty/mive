import sys
p='/home/user/mive/index.html'
s=open(p).read()
marker="\ninit();\n</script>"
assert s.count(marker)==1, s.count(marker)
chunk=open(sys.argv[1]).read()
s=s.replace(marker, "\n"+chunk+"\ninit();\n</script>")
open(p,'w').write(s)
print("inserted", len(chunk), "chars")
