"""Optional editorial triage. No stem, ID, answer positions or explanations as features.

Run in the checkout with Python, numpy, scipy and scikit-learn >= 1.6.
The CSV ranks items for human review. It is NOT a learner metric, an error
probability, a measure of item difficulty, or a comparison with actual exams.
"""
import csv
import json
from pathlib import Path
import re
import subprocess
import sys

import numpy as np
from scipy.sparse import hstack
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold
from sklearn.preprocessing import StandardScaler


def bank():
    code = """
    global.window={CIA_BANK:[]};
    for(const f of ['content/lessons','content/foundation','content/cases','content/applied','content/skills',
        'bank/diagnosis','bank/part1','bank/part2','bank/part3','bank/reinforcement'])require('./'+f+'.js');
    const db=window.__CIA_DATA__;
    const topics=db.syllabus.parts.flatMap(p=>p.sections.flatMap(s=>s.topics));
    const rows=db.questions.concat(db.cases,db.applied,require('./exam.js').parseBank(window.CIA_BANK));
    const index=Object.fromEntries(rows.map(q=>[q.id,q]));
    require('./objectives.js').index(topics,index,window.CIA_OBJECTIVES);
    console.log(JSON.stringify(rows.map(({id,options,answer,topicId,objectiveId,form,supplement})=>
      ({id,options,answer,topicId,objectiveId,form,supplement}))));
    """
    return json.loads(subprocess.check_output(
        ['node', '-e', code], cwd=Path(__file__).resolve().parents[1]))


def vocabulary(option):
    z = re.sub(r'[^\u4e00-\u9fff]', '', option['zh'])
    e = re.findall('[a-z]+', option['en'].lower())
    return ([z[i:i + 2] for i in range(len(z) - 1)] + e
            + [' '.join(e[i:i + 2]) for i in range(len(e) - 1)]
            + ['*' + z[:1], '*' + (e[0] if e else '')])


def style(option):
    en, zh = option['en'].lower(), option['zh']
    return [np.log1p(len(en)), np.log1p(len(zh)), np.log1p(len(en.split())),
            en.count(','), en.count(' and '), en.count(' or '), en.count(' to '),
            zh.count('并'), zh.count('、'), zh.count('，'), '的' in zh,
            'only' in en, 'all ' in en, 'without' in en, 'instead' in en,
            zh.startswith('由'), '不' in zh]


def screen(rows):
    # Hold out entire topics. Fit vocabulary and scales using training rows only.
    choices = np.array([opt for row in rows for opt in row['options']], dtype=object)
    groups = np.repeat([row['topicId'] for row in rows], 4)
    y = np.asarray([int(i == row['answer']) for row in rows for i in range(4)])
    shape = np.array([style(o) for o in choices])
    relative = shape - shape.reshape(-1, 4, shape.shape[-1]).mean(1).repeat(4, axis=0)
    x = np.hstack((shape, relative))
    margins = np.zeros(len(y))
    folds = GroupKFold(n_splits=8, shuffle=True, random_state=480)
    for train, test in folds.split(x, y, groups):
        words = TfidfVectorizer(analyzer=vocabulary, min_df=3, sublinear_tf=True)
        scale = StandardScaler().fit(x[train])
        a = hstack((words.fit_transform(choices[train]), scale.transform(x[train]) * .12))
        b = hstack((words.transform(choices[test]), scale.transform(x[test]) * .12))
        margins[test] = LogisticRegression(max_iter=300).fit(a, y[train]).decision_function(b)
    for row, scores in zip(rows, margins.reshape(-1, 4)):
        key = row['answer']
        margin = scores[key] - max(v for i, v in enumerate(scores) if i != key)
        form = row.get('form')
        file = ('bank/diagnosis.js' if form == 'T' else 'bank/part' + row['id'][0] + '.js'
                if form else 'bank/reinforcement.js' if row.get('supplement') else 'content/foundation.js')
        if row['id'][4] in ('L', 'P'):
            form = row['id'][4]
            file = 'content/cases.js' if form == 'L' else 'content/applied.js'
        yield margin, row['id'], form or ('S' if row.get('supplement') else 'F'), row.get('objectiveId', ''), file


if __name__ == '__main__':
    writer = csv.writer(sys.stdout, lineterminator='\n')
    writer.writerow(['review_order', 'id', 'group', 'primary_item', 'source', 'option_cue_margin'])
    for rank, (margin, qid, mode, objective, file) in enumerate(sorted(screen(bank()), reverse=True), 1):
        writer.writerow([rank, qid, mode, objective, file, round(margin, 4)])
