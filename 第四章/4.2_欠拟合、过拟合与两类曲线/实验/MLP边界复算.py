"""复算互动页中的一个 MLP 架构；默认隐藏层为 [8]，比较三个固定初始化。

安装依赖：python -m pip install numpy scipy scikit-learn threadpoolctl
默认运行：python MLP边界复算.py
两层网络：python MLP边界复算.py --hidden 8 16
线性模型：python MLP边界复算.py --hidden
改变衰减：python MLP边界复算.py --hidden 8 --weight-decay 0.05

采用实际优化计算，不读取互动页中的模型权重。数值停止不等于全局最优。
验证集只用于最终报告；初始化选择只比较训练目标。
"""
from pathlib import Path
import argparse
import json
import os
import time

for thread_name in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[thread_name] = "1"

import numpy as np
from scipy.optimize import minimize
from scipy.special import expit
from sklearn.datasets import make_moons
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from threadpoolctl import threadpool_limits

DEFAULT_WEIGHT_DECAY = 0.0005
SEEDS = [17, 29, 43]


def unpack(parameters, sizes):
    """按层还原连接系数和偏置；偏置独立保存且不参加平方惩罚。"""
    layers, offset = [], 0
    for n_in, n_out in zip(sizes[:-1], sizes[1:]):
        count = n_in * n_out
        weight = parameters[offset:offset + count].reshape(n_in, n_out)
        offset += count
        bias = parameters[offset:offset + n_out]
        offset += n_out
        layers.append((weight, bias))
    return layers


def initialize(sizes, seed):
    """使用固定种子的 Xavier 均匀初始化，所有偏置从零开始。"""
    rng, values = np.random.default_rng(seed), []
    for n_in, n_out in zip(sizes[:-1], sizes[1:]):
        limit = np.sqrt(6 / (n_in + n_out))
        values.extend([rng.uniform(-limit, limit, (n_in, n_out)).ravel(),
                       np.zeros(n_out)])
    return np.concatenate(values)


def objective_gradient(parameters, sizes, inputs, targets, weight_decay):
    """返回平均 BCE + λ/2·Σa² 及解析梯度；只惩罚连接系数 a。"""
    layers, activations = unpack(parameters, sizes), [inputs]
    for index, (weight, bias) in enumerate(layers):
        value = activations[-1] @ weight + bias
        activations.append(np.tanh(value) if index < len(layers) - 1 else value)
    logits = activations[-1]
    loss = np.mean(np.logaddexp(0, logits) - targets * logits)
    loss += weight_decay / 2 * sum(np.sum(weight * weight) for weight, _ in layers)
    delta, gradients = (expit(logits) - targets) / len(targets), []
    for index in range(len(layers) - 1, -1, -1):
        weight, _ = layers[index]
        dw = activations[index].T @ delta + weight_decay * weight
        db = delta.sum(axis=0)
        gradients.append((dw, db))
        if index > 0:
            delta = (delta @ weight.T) * (1 - activations[index] ** 2)
    flat = np.concatenate([value.ravel() for pair in reversed(gradients) for value in pair])
    return float(loss), flat


def predict_logits(parameters, sizes, raw_inputs, scaler):
    """先应用训练集的标准化规则，再计算原始输入的输出层得分。"""
    values, layers = scaler.transform(raw_inputs), unpack(parameters, sizes)
    for index, (weight, bias) in enumerate(layers):
        values = values @ weight + bias
        if index < len(layers) - 1:
            values = np.tanh(values)
    return values.ravel()


def fit_one(sizes, seed, inputs, targets, initial_budget, retry_budget, weight_decay):
    """达到预算上限时，以同一初始化增加总预算重算，保留实际停止诊断。"""
    started, attempts, initial = time.perf_counter(), [], initialize(sizes, seed)
    for budget in sorted(set([initial_budget, retry_budget])):
        result = minimize(objective_gradient, initial, args=(sizes, inputs, targets, weight_decay),
                          jac=True, method="L-BFGS-B", options={
                              "maxiter": budget, "maxfun": max(30000, budget * 4),
                              "gtol": 1e-7, "ftol": 1e-13, "maxls": 50, "maxcor": 20})
        attempts.append({"iteration_budget": budget, "iterations": int(result.nit),
                         "success": bool(result.success), "message": str(result.message)})
        # 只为达到预算上限追加计算；其他失败原因应保留并核查。
        if result.success or result.status != 1:
            break
    _, gradient = objective_gradient(result.x, sizes, inputs, targets, weight_decay)
    diagnostic = dict(seed=seed, objective=float(result.fun), iterations=int(result.nit),
                      evaluations=int(result.nfev), gradient_inf=float(np.max(np.abs(gradient))),
                      success=bool(result.success), status=int(result.status),
                      message=str(result.message), attempts=attempts,
                      seconds=round(time.perf_counter() - started, 3))
    return result.x, diagnostic


def polish_selected(parameters, sizes, inputs, targets, weight_decay, diagnostic):
    """所选解残差偏大时续算；最多三轮，仍未降低则明确保留数值局限。"""
    parameters, diagnostic = parameters.copy(), dict(diagnostic)
    original_gradient = diagnostic["gradient_inf"]
    phases, trace = [], list(diagnostic.get("trace", []))
    with threadpool_limits(limits=1):
        for round_index in range(3):
            value, gradient = objective_gradient(parameters, sizes, inputs, targets, weight_decay)
            if np.max(np.abs(gradient)) <= 1e-5:
                break
            phase_trace, offset = [], diagnostic["iterations"]
            def callback(current):
                loss, grad = objective_gradient(current, sizes, inputs, targets, weight_decay)
                phase_trace.append([offset + len(phase_trace) + 1, loss, float(np.max(np.abs(grad)))])
            # 重置拟牛顿历史并收紧目标变化容差，继续优化完全相同的目标。
            result = minimize(objective_gradient, parameters, args=(sizes, inputs, targets, weight_decay),
                              jac=True, method="L-BFGS-B", callback=callback, options={
                                  "maxiter": 8000, "maxfun": 30000, "gtol": 1e-7,
                                  "ftol": 1e-15, "maxls": 100, "maxcor": 20})
            new_gradient = float(np.max(np.abs(result.jac)))
            accept = np.isfinite(result.fun) and result.fun <= value
            phases.append(dict(round=round_index + 1, objective=float(result.fun),
                               gradient_inf=new_gradient, iterations=int(result.nit),
                               evaluations=int(result.nfev), success=bool(result.success),
                               message=str(result.message), accepted=bool(accept)))
            diagnostic["iterations"] += int(result.nit)
            diagnostic["evaluations"] += int(result.nfev)
            if accept:
                parameters = result.x
                diagnostic.update(objective=float(result.fun), gradient_inf=new_gradient,
                                  success=bool(result.success), status=int(result.status), message=str(result.message))
                trace.extend(phase_trace)
            if not accept:
                break
    diagnostic.update(polish_attempts=phases, gradient_before_polish=original_gradient,
                      gradient_tolerance_met=diagnostic["gradient_inf"] <= 1e-7,
                      residual_above_1e5=diagnostic["gradient_inf"] > 1e-5)
    if trace:
        diagnostic["trace"] = trace[::max(1, len(trace) // 100)] + [trace[-1]]
    return parameters, diagnostic


def main():
    """生成同一批数据并训练、比较、保存指定架构的三个初始化。"""
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--hidden", type=int, nargs="*", choices=[2, 8, 16], default=[8],
                        help="依次给出各隐藏层宽度，至多三层；不跟数字表示零隐藏层")
    parser.add_argument("--maxiter", type=int, default=8000, help="初次优化的迭代预算，默认 8000")
    parser.add_argument("--weight-decay", type=float, default=DEFAULT_WEIGHT_DECAY,
                        help="非负衰减强度 λ，默认 0.0005；互动页另有 0、0.0001、0.005、0.05")
    parser.add_argument("--retry-maxiter", type=int, default=30000,
                        help="触及上限后重算的总迭代预算，默认 30000；与初次预算相同可关闭追加")
    parser.add_argument("--output", type=Path, default=Path("MLP边界复算结果.json"), help="保存模型与诊断的 JSON 路径")
    args = parser.parse_args()
    if len(args.hidden) > 3 or args.maxiter < 1 or args.retry_maxiter < args.maxiter:
        parser.error("至多三层；迭代预算必须为正，追加总预算不得小于初次预算。")
    if not np.isfinite(args.weight_decay) or args.weight_decay < 0:
        parser.error("weight-decay 必须是非负有限数值。")
    raw, labels = make_moons(n_samples=420, noise=0.23, random_state=20261018)
    train, valid = train_test_split(np.arange(420), train_size=240,
                                    stratify=labels, random_state=20261018)
    scaler = StandardScaler().fit(raw[train])
    inputs, targets = scaler.transform(raw[train]), labels[train, None].astype(float)
    sizes, candidates, runs = [2, *args.hidden, 1], [], []
    with threadpool_limits(limits=1):
        for seed in SEEDS:
            parameters, run = fit_one(sizes, seed, inputs, targets, args.maxiter, args.retry_maxiter, args.weight_decay)
            candidates.append(parameters)
            runs.append(run)
            print(f"种子 {seed}：目标 {run['objective']:.9f}，迭代 {run['iterations']}，"
                  f"梯度∞范数 {run['gradient_inf']:.3e}，停止条件满足={run['success']}")
    selected = int(np.argmin([run["objective"] for run in runs]))
    parameters, runs[selected] = polish_selected(candidates[selected], sizes, inputs, targets,
                                                args.weight_decay, runs[selected])
    if runs[selected]["polish_attempts"]:
        print(f"所选解完成 {len(runs[selected]['polish_attempts'])} 轮严格容差续算；"
              f"最终梯度∞范数 {runs[selected]['gradient_inf']:.3e}。")
    logits = predict_logits(parameters, sizes, raw, scaler)
    probabilities = expit(logits)
    losses = np.logaddexp(0, logits) - labels * logits
    squared_norm = float(sum(np.sum(w * w) for w, _ in unpack(parameters, sizes)))
    arch = "-".join(map(str, args.hidden)) or "linear"
    model = dict(key=f"{arch}|wd={args.weight_decay:g}", architecture_key=arch,
                 weight_decay=args.weight_decay, hidden=args.hidden,
                 parameters=len(parameters), selected_run=selected, runs=runs,
                 weights=[dict(weight=w.tolist(), bias=b.tolist()) for w, b in unpack(parameters, sizes)],
                 train_accuracy=float(np.mean((probabilities[train] >= 0.5) == labels[train])),
                 validation_accuracy=float(np.mean((probabilities[valid] >= 0.5) == labels[valid])),
                 train_bce=float(np.mean(losses[train])), validation_bce=float(np.mean(losses[valid])),
                 weight_squared_norm=squared_norm, weight_norm=float(np.sqrt(squared_norm)),
                 penalty=args.weight_decay / 2 * squared_norm,
                 sample_probabilities=probabilities.tolist())
    report = dict(config=dict(data="make_moons", samples=420, noise=0.23, data_seed=20261018,
                             regularization_lambda=args.weight_decay, penalize_bias=False,
                             initialization_seeds=SEEDS, selection="仅比较训练目标", threshold=0.5),
                  data=dict(x=raw.tolist(), y=labels.tolist(), train_indices=train.tolist(),
                            validation_indices=valid.tolist(), mean=scaler.mean_.tolist(), scale=scaler.scale_.tolist()),
                  model=model)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"结构 {args.hidden or '线性'}；λ={args.weight_decay:g}；参数 {len(parameters)}；采用种子 {runs[selected]['seed']}。")
    print(f"训练正确率 {model['train_accuracy']:.4%}；验证正确率 {model['validation_accuracy']:.4%}。")
    print(f"结果已保存到 {args.output}。非凸网络的停止诊断不能证明全局最优。")
    if args.weight_decay == 0:
        print("λ=0 时不惩罚系数；若训练数据可分，BCE 可能只有趋近零的下确界，未必存在有限参数最优解。")
    if runs[selected]["residual_above_1e5"]:
        print("所选解续算后梯度残差仍偏大：存在数值停滞，不能称为达到梯度精度。")
    if not all(run["success"] for run in runs):
        print("注意：存在未满足停止条件的运行，请检查诊断并增加预算或修正失败原因。")


if __name__ == "__main__":
    main()
