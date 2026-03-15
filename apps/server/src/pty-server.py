#!/usr/bin/env python3
"""
PTY Server - 创建真正的伪终端
通过 stdin/stdout 与 Node.js 通信
"""

import pty
import os
import sys
import select
import json
import signal

def main():
    working_dir = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('HOME', '/')

    # 创建 PTY
    pid, master_fd = pty.fork()

    if pid == 0:
        # 子进程 - 执行 shell
        os.chdir(working_dir)
        os.environ['TERM'] = 'xterm-256color'
        os.environ['COLORTERM'] = 'truecolor'
        os.execv('/bin/zsh', ['/bin/zsh', '-l'])
    else:
        # 父进程 - 处理 I/O
        # 设置 master_fd 为非阻塞
        import fcntl
        flags = fcntl.fcntl(master_fd, fcntl.F_GETFL)
        fcntl.fcntl(master_fd, fcntl.F_SETFL, flags | os.O_NONBLOCK)

        # 设置 stdin 为非阻塞
        stdin_flags = fcntl.fcntl(sys.stdin, fcntl.F_GETFL)
        fcntl.fcntl(sys.stdin, fcntl.F_SETFL, stdin_flags | os.O_NONBLOCK)

        # 通知已就绪
        print(json.dumps({'type': 'ready', 'pid': pid}), flush=True)

        # 主循环
        while True:
            try:
                r, w, e = select.select([master_fd, sys.stdin], [], [], 0.1)

                if sys.stdin in r:
                    # 从 Node.js 读取命令
                    try:
                        line = sys.stdin.readline()
                        if line:
                            msg = json.loads(line.strip())
                            if msg.get('type') == 'input':
                                os.write(master_fd, msg['data'].encode())
                            elif msg.get('type') == 'resize':
                                # 调整终端大小
                                import struct
                                import fcntl
                                import termios
                                cols = msg.get('cols', 80)
                                rows = msg.get('rows', 24)
                                winsize = struct.pack('HHHH', rows, cols, 0, 0)
                                fcntl.ioctl(master_fd, termios.TIOCSWINSZ, winsize)
                            elif msg.get('type') == 'kill':
                                os.kill(pid, signal.SIGTERM)
                                break
                    except (json.JSONDecodeError, EOFError, BlockingIOError):
                        pass

                if master_fd in r:
                    # 从 PTY 读取输出
                    try:
                        data = os.read(master_fd, 65536)
                        if data:
                            output = json.dumps({
                                'type': 'output',
                                'data': data.decode('utf-8', errors='replace')
                            })
                            print(output, flush=True)
                        else:
                            # PTY 关闭
                            break
                    except OSError:
                        break

            except (select.error, OSError):
                break

        # 等待子进程结束
        _, status = os.waitpid(pid, 0)
        print(json.dumps({'type': 'exit', 'code': status}), flush=True)

if __name__ == '__main__':
    main()
