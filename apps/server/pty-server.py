#!/usr/bin/env python3
"""
PTY Server - 直接启动 Claude Code
"""

import pty
import os
import sys
import select
import json
import signal
import fcntl

def main():
    working_dir = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('HOME', '/')

    # 创建 PTY
    pid, master_fd = pty.fork()

    if pid == 0:
        # 子进程 - 直接启动 Claude Code
        os.chdir(working_dir)
        os.environ['TERM'] = 'xterm-256color'
        os.environ['COLORTERM'] = 'truecolor'
        os.execvp('claude', ['claude', '--dangerously-skip-permissions'])
    else:
        # 父进程
        # 设置 PTY master 为非阻塞
        flags = fcntl.fcntl(master_fd, fcntl.F_GETFL)
        fcntl.fcntl(master_fd, fcntl.F_SETFL, flags | os.O_NONBLOCK)

        # 通知就绪
        print(json.dumps({'type': 'ready', 'pid': pid}), file=sys.stderr, flush=True)

        buffer = b""
        stdin_fd = sys.stdin.fileno()

        while True:
            try:
                # 等待 PTY 输出或 stdin 输入
                r, _, _ = select.select([master_fd, stdin_fd], [], [], 0.1)

                # 从 stdin 读取命令
                if stdin_fd in r:
                    try:
                        data = os.read(stdin_fd, 4096)
                        if data:
                            buffer += data
                            # 按行处理
                            while b'\n' in buffer:
                                line, buffer = buffer.split(b'\n', 1)
                                line = line.decode('utf-8').strip()
                                if line:
                                    try:
                                        msg = json.loads(line)
                                        data_preview = msg.get('data', '')[:50] if msg.get('data') else ''
                                        print(f'[PTY] Got: {msg.get("type")} data="{data_preview}"', file=sys.stderr, flush=True)
                                        if msg.get('type') == 'input':
                                            to_write = msg['data'].encode('utf-8')
                                            written = os.write(master_fd, to_write)
                                            print(f'[PTY] Wrote {written} bytes to master_fd', file=sys.stderr, flush=True)
                                    except json.JSONDecodeError as e:
                                        print(f'[PTY] JSON error: {e}', file=sys.stderr, flush=True)
                    except BlockingIOError:
                        pass

                # 从 PTY 读取输出
                if master_fd in r:
                    try:
                        data = os.read(master_fd, 65536)
                        if data:
                            sys.stdout.buffer.write(data)
                            sys.stdout.buffer.flush()
                        else:
                            break
                    except OSError:
                        break

            except (select.error, OSError):
                break

        try:
            os.waitpid(pid, 0)
        except:
            pass
        print(json.dumps({'type': 'exit'}), file=sys.stderr, flush=True)

if __name__ == '__main__':
    signal.signal(signal.SIGCHLD, signal.SIG_IGN)
    main()
