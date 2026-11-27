import socket
import ssl
import sys

shard = sys.argv[1] if len(sys.argv) > 1 else "ac-367sjp3-shard-00-00.4vutw8r.mongodb.net"
port = int(sys.argv[2]) if len(sys.argv) > 2 else 27017

try:
    ctx = ssl.create_default_context()
    s = ctx.wrap_socket(socket.socket(), server_hostname=shard)
    s.settimeout(10)
    s.connect((shard, port))
    print(f"SUCCESS:{s.version()}")
    s.close()
except ssl.SSLError as e:
    err_str = str(e)
    if "alert internal error" in err_str.lower():
        print(f"ERROR_IP_WHITELIST:{err_str}")
    else:
        print(f"ERROR_SSL:{err_str}")
except Exception as e:
    print(f"ERROR_GENERIC:{str(e)}")
